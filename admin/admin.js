/* AZ TECH Maroc – espace administration */
(() => {
    'use strict';

    const config = window.AZ_CONFIG;
    const db = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
    const BUCKET = 'shop-images';
    const CATEGORY_LABELS = {
        telephones: 'Téléphones', laptops: 'Ordinateurs portables', accessoires: 'Accessoires',
        televiseurs: 'Téléviseurs', electromenagers: 'Électroménager'
    };
    const STATUS = {
        nouvelle: { label: 'Nouvelle', cls: 'bg-orange-100 text-orange-800' },
        confirmee: { label: 'Confirmée', cls: 'bg-blue-100 text-blue-800' },
        livree: { label: 'Livrée', cls: 'bg-green-100 text-green-800' },
        annulee: { label: 'Annulée', cls: 'bg-gray-200 text-gray-700' }
    };

    const state = { orders: [], products: [], delivery: [], currentOrder: null, productImages: [] };
    const $ = selector => document.querySelector(selector);

    // ---------- helpers ----------
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const money = value => Number(value || 0).toLocaleString('fr-MA') + ' DH';
    const dateTime = value => new Date(value).toLocaleString('fr-MA', { dateStyle: 'short', timeStyle: 'short' });
    const toEmail = username => username.includes('@') ? username.trim() : `${username.trim().toLowerCase()}@aztechma.ma`;
    const numberOrNull = value => value === '' || value == null ? null : Number(value);

    let toastTimer;
    function toast(message, isError = false) {
        const el = $('#toast');
        el.textContent = message;
        el.className = `fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-3 text-sm font-semibold shadow-lg ${isError ? 'bg-red-600 text-white' : 'bg-brand-blue text-white'}`;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.add('hidden'), 3500);
    }

    function check(result) {
        if (result.error) throw result.error;
        return result.data;
    }

    function phoneForWhatsapp(phone) {
        let digits = String(phone).replace(/\D/g, '');
        if (digits.startsWith('00')) digits = digits.slice(2);
        if (digits.startsWith('0')) digits = '212' + digits.slice(1);
        return digits;
    }

    // ---------- auth ----------
    async function showView() {
        const { data: { session } } = await db.auth.getSession();
        if (!session) {
            $('#login-view').classList.remove('hidden');
            $('#app-view').classList.add('hidden');
            $('#admin-header-user').classList.add('hidden');
            return;
        }
        const admin = await db.from('shop_admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
        if (!admin.data) {
            await db.auth.signOut();
            $('#login-message').textContent = 'Ce compte n’a pas accès à l’administration.';
            $('#login-message').classList.remove('hidden');
            return showView();
        }
        $('#login-view').classList.add('hidden');
        $('#app-view').classList.remove('hidden');
        $('#admin-header-user').classList.remove('hidden');
        $('#admin-header-user').classList.add('flex');
        $('#account-email').textContent = session.user.email;
        switchTab(location.hash.slice(1) || 'orders');
    }

    $('#login-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        $('#login-message').classList.add('hidden');
        const { error } = await db.auth.signInWithPassword({
            email: toEmail(form.username.value),
            password: form.password.value
        });
        button.disabled = false;
        if (error) {
            $('#login-message').textContent = 'Nom d’utilisateur ou mot de passe incorrect.';
            $('#login-message').classList.remove('hidden');
            return;
        }
        form.password.value = '';
        showView();
    });

    $('#logout-button').addEventListener('click', async () => {
        await db.auth.signOut();
        showView();
    });

    // ---------- tabs ----------
    const loaders = { orders: loadOrders, products: loadProducts, delivery: loadDelivery, settings: loadSettings, account: () => {} };
    function switchTab(tab) {
        if (!loaders[tab]) tab = 'orders';
        document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.toggle('hidden', panel.id !== `tab-${tab}`));
        document.querySelectorAll('.admin-tab').forEach(button => {
            if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
            else button.removeAttribute('aria-current');
        });
        history.replaceState(null, '', `#${tab}`);
        loaders[tab]().catch(error => toast(error.message, true));
    }
    document.querySelectorAll('.admin-tab').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tab)));
    document.querySelectorAll('dialog [data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));

    // ---------- orders ----------
    async function loadOrders() {
        state.orders = check(await db.from('shop_orders').select('*').order('created_at', { ascending: false }).limit(500));
        renderOrders();
    }

    function renderOrders() {
        const query = $('#orders-search').value.trim().toLowerCase();
        const status = $('#orders-filter').value;
        const count = key => state.orders.filter(order => order.status === key).length;
        $('#stat-new').textContent = count('nouvelle');
        $('#stat-confirmed').textContent = count('confirmee');
        $('#stat-delivered').textContent = count('livree');
        $('#stat-revenue').textContent = money(state.orders.filter(o => o.status === 'livree').reduce((s, o) => s + Number(o.total), 0));
        const badge = $('#new-orders-badge');
        badge.textContent = count('nouvelle');
        badge.classList.toggle('hidden', !count('nouvelle'));

        const list = state.orders.filter(order => {
            if (status && order.status !== status) return false;
            if (!query) return true;
            const text = [order.id, order.first_name, order.last_name, order.phone, order.address, ...order.items.map(i => i.title)].join(' ').toLowerCase();
            return text.includes(query);
        });
        $('#orders-list').innerHTML = list.length ? list.map(order => `
            <button type="button" data-order="${order.id}" class="flex w-full flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4 text-start hover:border-brand-orange sm:flex-row sm:items-center sm:justify-between">
                <span class="min-w-0">
                    <span class="flex flex-wrap items-center gap-2">
                        <strong class="text-brand-blue">N° ${order.id}</strong>
                        <span class="rounded-full px-2 py-0.5 text-xs font-bold ${STATUS[order.status].cls}">${STATUS[order.status].label}</span>
                        <span class="text-xs text-gray-500">${dateTime(order.created_at)}</span>
                    </span>
                    <span class="mt-1 block font-semibold">${escapeHtml(order.first_name)} ${escapeHtml(order.last_name)} · ${escapeHtml(order.phone)}</span>
                    <span class="block truncate text-sm text-gray-600">${order.items.map(i => `${escapeHtml(i.title)} × ${i.quantity}`).join(', ')}</span>
                </span>
                <span class="whitespace-nowrap text-lg font-bold text-brand-blue">${money(order.total)}</span>
            </button>`).join('')
            : '<p class="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500">Aucune commande.</p>';
    }

    $('#orders-search').addEventListener('input', renderOrders);
    $('#orders-filter').addEventListener('change', renderOrders);
    $('#orders-refresh').addEventListener('click', () => loadOrders().then(() => toast('Commandes actualisées')).catch(e => toast(e.message, true)));
    $('#orders-list').addEventListener('click', event => {
        const button = event.target.closest('[data-order]');
        if (button) openOrder(Number(button.dataset.order));
    });

    function openOrder(id) {
        const order = state.orders.find(item => item.id === id);
        if (!order) return;
        state.currentOrder = order;
        $('#order-dialog-title').textContent = `N° ${order.id} · ${STATUS[order.status].label}`;
        $('#order-dialog-details').innerHTML = `
            <p><strong>${escapeHtml(order.first_name)} ${escapeHtml(order.last_name)}</strong></p>
            <p>${escapeHtml(order.phone)}</p>
            <p class="whitespace-pre-line">${escapeHtml(order.address)}</p>
            <p class="mt-1 text-xs text-gray-500">${dateTime(order.created_at)}</p>
            <div class="mt-3 border-t border-gray-200 pt-3">
                ${order.items.map(i => `<div class="flex justify-between gap-3"><span>${escapeHtml(i.title)} × ${i.quantity}</span><span class="whitespace-nowrap">${money(i.unitPrice * i.quantity)}</span></div>`).join('')}
                <div class="mt-2 flex justify-between gap-3 text-gray-600"><span>Livraison · ${escapeHtml(order.delivery_name)}</span><span>${Number(order.delivery_price) ? money(order.delivery_price) : 'Gratuite'}</span></div>
                <div class="mt-2 flex justify-between gap-3 border-t border-gray-200 pt-2 font-bold"><span>Total</span><span>${money(order.total)}</span></div>
            </div>`;
        $('#order-note').value = order.admin_note || '';
        const message = `Bonjour ${order.first_name}, ici AZ TECH Maroc. Nous confirmons votre commande N° ${order.id} (${money(order.total)}). Êtes-vous disponible pour la livraison ?`;
        $('#order-whatsapp').href = `https://wa.me/${phoneForWhatsapp(order.phone)}?text=${encodeURIComponent(message)}`;
        document.querySelectorAll('#order-dialog [data-status]').forEach(button => button.classList.toggle('hidden', button.dataset.status === order.status));
        $('#order-dialog').showModal();
    }

    async function saveOrder(changes) {
        const order = state.currentOrder;
        check(await db.from('shop_orders').update(changes).eq('id', order.id));
        Object.assign(order, changes);
        renderOrders();
    }

    document.querySelectorAll('#order-dialog [data-status]').forEach(button => button.addEventListener('click', async () => {
        try {
            await saveOrder({ status: button.dataset.status, admin_note: $('#order-note').value });
            $('#order-dialog').close();
            toast(`Commande ${STATUS[button.dataset.status].label.toLowerCase()}`);
        } catch (error) { toast(error.message, true); }
    }));
    $('#order-note').addEventListener('change', () => saveOrder({ admin_note: $('#order-note').value }).then(() => toast('Note enregistrée')).catch(e => toast(e.message, true)));

    // ---------- products ----------
    async function loadProducts() {
        state.products = check(await db.from('shop_products').select('*').order('sort').order('id', { ascending: false }));
        renderProducts();
    }

    function stockLabel(p) {
        if (p.stock == null) return ' · stock non suivi';
        if (p.stock === 0) return ' · <span class="font-bold text-red-700">rupture de stock</span>';
        return ` · stock : <strong>${p.stock}</strong>`;
    }

    function renderProducts() {
        const query = $('#products-search').value.trim().toLowerCase();
        const list = state.products.filter(p => !query || `${p.title} ${p.brand} ${p.category}`.toLowerCase().includes(query));
        $('#products-list').innerHTML = list.length ? list.map(p => `
            <div class="product-row">
            <button type="button" data-product="${p.id}" class="product-open">
                <img src="${escapeHtml(p.images[0] || '/assets/az-symbol.png')}" alt="" class="h-16 w-16 shrink-0 rounded-lg bg-gray-50 object-contain">
                <span class="min-w-0 flex-1">
                    <span class="block truncate font-semibold text-brand-blue">${escapeHtml(p.title)}</span>
                    <span class="block text-sm text-gray-500">${escapeHtml(p.brand)} · ${CATEGORY_LABELS[p.category]}${p.active ? '' : ' · <span class="font-bold text-red-700">masqué</span>'}<span data-stock-label="${p.id}">${stockLabel(p)}</span></span>
                </span>
                <span class="text-end">
                    ${p.old_price ? `<span class="block text-xs text-gray-400 line-through">${money(p.old_price)}</span>` : ''}
                    <span class="block whitespace-nowrap font-bold text-brand-blue">${money(p.price)}</span>
                </span>
            </button>
            <form class="stock-form" data-stock-form="${p.id}">
                <label>Stock<input name="stock" type="number" min="0" max="1000000" step="1" inputmode="numeric" placeholder="—" value="${p.stock ?? ''}" aria-label="Stock de ${escapeHtml(p.title)}"></label>
                <button type="submit">Enregistrer</button>
            </form>
            </div>`).join('')
            : '<p class="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500">Aucun article.</p>';
    }
    $('#products-search').addEventListener('input', renderProducts);
    $('#products-list').addEventListener('click', event => {
        const button = event.target.closest('[data-product]');
        if (button) openProduct(state.products.find(p => p.id === Number(button.dataset.product)));
    });
    // Stock modifiable directement dans la liste
    $('#products-list').addEventListener('submit', async event => {
        const form = event.target.closest('[data-stock-form]');
        if (!form) return;
        event.preventDefault();
        const product = state.products.find(p => p.id === Number(form.dataset.stockForm));
        const stock = numberOrNull(form.stock.value);
        const button = form.querySelector('button');
        button.disabled = true;
        try {
            // N'écrit que si le stock n'a pas bougé entre-temps (une commande a pu le faire baisser)
            let query = db.from('shop_products').update({ stock, updated_at: new Date().toISOString() }).eq('id', product.id);
            query = product.stock == null ? query.is('stock', null) : query.eq('stock', product.stock);
            const saved = check(await query.select('id'));
            if (!saved.length) {
                const fresh = check(await db.from('shop_products').select('stock').eq('id', product.id).maybeSingle());
                if (!fresh) throw new Error('Article introuvable. Actualisez la page.');
                product.stock = fresh.stock;
                form.stock.value = fresh.stock ?? '';
                toast('Le stock a changé entre-temps (commande ?). Vérifiez le nombre puis réessayez.', true);
            } else {
                product.stock = stock;
                toast('Stock enregistré');
            }
            document.querySelector(`[data-stock-label="${product.id}"]`).innerHTML = stockLabel(product);
        } catch (error) { toast(error.message, true); }
        finally { button.disabled = false; }
    });
    $('#add-product-button').addEventListener('click', () => openProduct(null));

    function openProduct(product) {
        const form = $('#product-form');
        form.reset();
        $('#product-form-message').classList.add('hidden');
        $('#product-dialog-title').textContent = product ? 'Modifier l’article' : 'Ajouter un article';
        form.id.value = product ? product.id : '';
        form.title.value = product ? product.title : '';
        form.brand.value = product ? product.brand : '';
        form.category.value = product ? product.category : 'accessoires';
        form.price.value = product ? product.price : '';
        form.old_price.value = product && product.old_price != null ? product.old_price : '';
        form.description.value = product ? product.description : '';
        form.active.checked = product ? product.active : true;
        form.sort.value = product ? product.sort : 0;
        form.stock.value = product && product.stock != null ? product.stock : '';
        state.productImages = product ? [...product.images] : [];
        $('#delete-product-button').classList.toggle('hidden', !product);
        renderProductImages();
        $('#product-dialog').showModal();
    }

    function renderProductImages() {
        $('#product-images').innerHTML = state.productImages.map((url, index) => `
            <div class="relative h-24 w-24 rounded-lg border ${index === 0 ? 'border-brand-orange' : 'border-gray-200'} bg-gray-50 p-1">
                <img src="${escapeHtml(url)}" alt="" class="h-full w-full object-contain">
                <div class="absolute inset-x-0 bottom-0 flex justify-between bg-white/90 text-xs">
                    <button type="button" data-img-left="${index}" class="px-2 py-0.5" aria-label="Déplacer à gauche">◀</button>
                    <button type="button" data-img-remove="${index}" class="px-2 py-0.5 text-red-700" aria-label="Retirer la photo">✕</button>
                    <button type="button" data-img-right="${index}" class="px-2 py-0.5" aria-label="Déplacer à droite">▶</button>
                </div>
            </div>`).join('');
    }
    $('#product-images').addEventListener('click', event => {
        const images = state.productImages;
        const t = event.target;
        if (t.dataset.imgRemove) images.splice(Number(t.dataset.imgRemove), 1);
        else if (t.dataset.imgLeft) { const i = Number(t.dataset.imgLeft); if (i > 0) [images[i - 1], images[i]] = [images[i], images[i - 1]]; }
        else if (t.dataset.imgRight) { const i = Number(t.dataset.imgRight); if (i < images.length - 1) [images[i + 1], images[i]] = [images[i], images[i + 1]]; }
        else return;
        renderProductImages();
    });

    async function uploadImage(blob, type) {
        const ext = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[type] || 'jpg';
        const path = `products/${crypto.randomUUID()}.${ext}`;
        check(await db.storage.from(BUCKET).upload(path, blob, { contentType: type || 'image/jpeg', cacheControl: '31536000' }));
        return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }

    $('#product-image-input').addEventListener('change', async event => {
        const files = [...event.target.files];
        event.target.value = '';
        for (const file of files) {
            if (file.size > 5 * 1024 * 1024) { toast(`${file.name} dépasse 5 Mo`, true); continue; }
            try {
                state.productImages.push(await uploadImage(file, file.type));
                renderProductImages();
            } catch (error) { toast(error.message, true); }
        }
    });

    $('#product-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const row = {
            title: form.title.value.trim(),
            brand: form.brand.value.trim(),
            category: form.category.value,
            price: Number(form.price.value),
            old_price: numberOrNull(form.old_price.value),
            description: form.description.value.replace(/\r\n?/g, '\n').trim(),
            images: state.productImages,
            active: form.active.checked,
            sort: Number(form.sort.value || 0),
            stock: numberOrNull(form.stock.value),
            updated_at: new Date().toISOString()
        };
        try {
            if (form.id.value) check(await db.from('shop_products').update(row).eq('id', Number(form.id.value)));
            else check(await db.from('shop_products').insert(row));
            $('#product-dialog').close();
            toast('Article enregistré');
            loadProducts();
        } catch (error) {
            $('#product-form-message').textContent = error.message;
            $('#product-form-message').className = 'rounded-lg bg-red-50 p-3 text-sm text-red-700';
        }
    });

    $('#delete-product-button').addEventListener('click', async () => {
        const form = $('#product-form');
        if (!form.id.value || !confirm('Supprimer définitivement cet article ? (Pour le cacher seulement, décochez « Visible sur le site ».)')) return;
        try {
            check(await db.from('shop_products').delete().eq('id', Number(form.id.value)));
            $('#product-dialog').close();
            toast('Article supprimé');
            loadProducts();
        } catch (error) { toast(error.message, true); }
    });

    // Copy photos hosted on other sites into our own storage
    $('#import-images-button').addEventListener('click', async () => {
        const own = `${config.supabaseUrl}/storage/v1/object/public/${BUCKET}/`;
        const todo = state.products.filter(p => p.images.some(url => !url.startsWith(own)));
        if (!todo.length) { toast('Toutes les photos sont déjà dans votre stockage'); return; }
        if (!confirm(`Copier les photos de ${todo.length} article(s) dans votre propre stockage ?`)) return;
        let copied = 0, failed = 0;
        for (const product of todo) {
            const images = [];
            for (const url of product.images) {
                if (url.startsWith(own)) { images.push(url); continue; }
                try {
                    const response = await fetch(url);
                    if (!response.ok) throw new Error(response.status);
                    const blob = await response.blob();
                    images.push(await uploadImage(blob, blob.type));
                    copied++;
                } catch {
                    images.push(url);
                    failed++;
                }
            }
            await db.from('shop_products').update({ images }).eq('id', product.id);
        }
        toast(`${copied} photo(s) copiée(s)${failed ? `, ${failed} échec(s)` : ''}`, failed > 0);
        loadProducts();
    });

    // ---------- delivery ----------
    async function loadDelivery() {
        state.delivery = check(await db.from('shop_delivery_modes').select('*').order('sort').order('id'));
        $('#delivery-list').innerHTML = state.delivery.length ? state.delivery.map(mode => `
            <button type="button" data-delivery="${mode.id}" class="flex w-full items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 text-start hover:border-brand-orange">
                <span>
                    <span class="block font-semibold text-brand-blue">${escapeHtml(mode.name)}${mode.active ? '' : ' <span class="text-sm font-bold text-red-700">(désactivé)</span>'}</span>
                    <span class="block text-sm text-gray-500">${escapeHtml(mode.description)}</span>
                    ${mode.free_from != null ? `<span class="block text-xs text-green-700">Gratuite dès ${money(mode.free_from)}</span>` : ''}
                </span>
                <span class="whitespace-nowrap font-bold text-brand-blue">${Number(mode.price) ? money(mode.price) : 'Gratuite'}</span>
            </button>`).join('')
            : '<p class="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500">Aucun mode de livraison : les clients ne pourront pas commander.</p>';
    }
    $('#delivery-list').addEventListener('click', event => {
        const button = event.target.closest('[data-delivery]');
        if (button) openDelivery(state.delivery.find(m => m.id === Number(button.dataset.delivery)));
    });
    $('#add-delivery-button').addEventListener('click', () => openDelivery(null));

    function openDelivery(mode) {
        const form = $('#delivery-form');
        form.reset();
        form.id.value = mode ? mode.id : '';
        form.name.value = mode ? mode.name : '';
        form.description.value = mode ? mode.description : '';
        form.price.value = mode ? mode.price : '';
        form.free_from.value = mode && mode.free_from != null ? mode.free_from : '';
        form.sort.value = mode ? mode.sort : state.delivery.length + 1;
        form.active.checked = mode ? mode.active : true;
        $('#delete-delivery-button').classList.toggle('hidden', !mode);
        $('#delivery-dialog').showModal();
    }

    $('#delivery-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const row = {
            name: form.name.value.trim(),
            description: form.description.value.trim(),
            price: Number(form.price.value),
            free_from: numberOrNull(form.free_from.value),
            sort: Number(form.sort.value || 0),
            active: form.active.checked
        };
        try {
            if (form.id.value) check(await db.from('shop_delivery_modes').update(row).eq('id', Number(form.id.value)));
            else check(await db.from('shop_delivery_modes').insert(row));
            $('#delivery-dialog').close();
            toast('Mode de livraison enregistré');
            loadDelivery();
        } catch (error) { toast(error.message, true); }
    });

    $('#delete-delivery-button').addEventListener('click', async () => {
        const form = $('#delivery-form');
        if (!form.id.value || !confirm('Supprimer ce mode de livraison ?')) return;
        try {
            check(await db.from('shop_delivery_modes').delete().eq('id', Number(form.id.value)));
            $('#delivery-dialog').close();
            toast('Mode supprimé');
            loadDelivery();
        } catch (error) { toast(error.message, true); }
    });

    // ---------- settings ----------
    async function loadSettings() {
        const rows = check(await db.from('shop_settings').select('key,value'));
        const form = $('#settings-form');
        rows.forEach(({ key, value }) => { if (form[key]) form[key].value = value; });
    }
    $('#settings-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        let whatsapp = form.whatsapp_number.value.replace(/\D/g, '');
        if (whatsapp.startsWith('0')) whatsapp = '212' + whatsapp.slice(1);
        form.whatsapp_number.value = whatsapp;
        const rows = ['whatsapp_number', 'store_phone_display', 'store_email', 'store_address']
            .map(key => ({ key, value: form[key].value.trim() }));
        try {
            check(await db.from('shop_settings').upsert(rows));
            toast('Paramètres enregistrés : le site utilise maintenant ce numéro');
        } catch (error) { toast(error.message, true); }
    });

    // ---------- account ----------
    $('#password-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        if (form.password.value !== form.confirm.value) { toast('Les deux mots de passe sont différents', true); return; }
        const { error } = await db.auth.updateUser({ password: form.password.value });
        if (error) { toast(error.message, true); return; }
        form.reset();
        toast('Mot de passe modifié');
    });

    showView();
})();
