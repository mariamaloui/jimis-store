// ==========================================
// 1. Configuration Firebase
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyBBlHr1tN9w3gu4k_Rl0XaOUjmvLr_rHWw",
  authDomain: "jimis-store.firebaseapp.com",
  projectId: "jimis-store",
  storageBucket: "jimis-store.firebasestorage.app",
  messagingSenderId: "828700761344",
  appId: "1:828700761344:web:27e516612bf44ae9bf67e5",
  measurementId: "G-MMV2Q98RWB"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

const ADMIN_EMAIL = "adminmariem127.0@gmail.com"; 
let allProductsList = [];
let selectedCategory = 'all';
let selectedColorObject = null;
let homeSelectedColors = {}; // تخزين ألوان المنتجات المحددة في الصفحة الرئيسية
let currentDetailProduct = null; // المنتج المعروض حاليًا في صفحة التفاصيل

// ==========================================
// 2. Initialisation au chargement de la page
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    checkAdminAuth();
    loadProductsFromFirebase();
    updateBadges();
    setupProductForm();

    if (window.location.pathname.includes('product-detail.html')) {
        loadProductDetails();
    }

    if (window.location.pathname.includes('cart.html')) {
        displayCartItems();
    }

    if (window.location.pathname.includes('favorites.html')) {
        displayFavoritesItems();
    }
});

// ==========================================
// 3. Vérification des accès Admin
// ==========================================
function checkAdminAuth() {
    const adminPanel = document.getElementById('admin-panel');
    auth.onAuthStateChanged((user) => {
        if (user && user.email === ADMIN_EMAIL) {
            if (adminPanel) adminPanel.style.display = 'block';
        } else {
            if (adminPanel) adminPanel.style.display = 'none';
        }
    });
}

// ==========================================
// 4. Chargement & Affichage des produits
// ==========================================
function loadProductsFromFirebase() {
    const otherGrid = document.getElementById('other-products-grid');
    if (!otherGrid) return;

    db.collection("products").onSnapshot((querySnapshot) => {
        allProductsList = [];
        querySnapshot.forEach((doc) => {
            allProductsList.push({ id: doc.id, ...doc.data() });
        });

        renderFilteredProducts();

        auth.onAuthStateChanged((user) => {
            if (user && user.email === ADMIN_EMAIL) {
                document.querySelectorAll('.admin-buttons').forEach(el => el.style.display = 'flex');
            }
        });
    });
}

function renderFilteredProducts() {
    const bestGrid = document.getElementById('best-sellers-grid');
    const bestSec = document.getElementById('best-sellers-section');
    const newGrid = document.getElementById('new-arrivals-grid');
    const newSec = document.getElementById('new-arrivals-section');
    const otherGrid = document.getElementById('other-products-grid');

    if (!otherGrid) return;

    let filtered = allProductsList;
    if (selectedCategory !== 'all') {
        filtered = allProductsList.filter(p => p.categories && p.categories.includes(selectedCategory));
    }

    const bestSellers = filtered.filter(p => p.bestSeller);
    const newArrivals = filtered.filter(p => p.isNew && !p.bestSeller);
    const otherProducts = filtered.filter(p => !p.bestSeller && !p.isNew);

    const createProductCardHTML = (product) => {
        const images = Array.isArray(product.imgs) && product.imgs.length > 0 
            ? product.imgs 
            : [product.img || 'photo/logobg.png'];
        const isOutOfStock = product.outOfStock || false;
        const safeName = (product.name || '').replace(/'/g, "\\'");
        const hasColors = Array.isArray(product.colors) && product.colors.length > 0;

        // ضبط اللون الافتراضي للمنتوج في الصفحة الرئيسية
        if (hasColors && !homeSelectedColors[product.id]) {
            homeSelectedColors[product.id] = product.colors[0];
        }

        return `
            <div class="product-card" id="card-${product.id}">
                <div class="image-container" onclick="goToProductDetail('${product.id}')">
                    <div class="slider-wrapper">
                        ${images.map((imgSrc, index) => `
                            <img src="${imgSrc}" class="product-img ${index === 0 ? 'active' : ''}" id="img-${product.id}-${index}" alt="${product.name}">
                        `).join('')}
                    </div>
                    ${images.length > 1 ? `
                        <button class="slider-btn prev-btn" onclick="event.stopPropagation(); changeImage(this, -1)">&#10094;</button>
                        <button class="slider-btn next-btn" onclick="event.stopPropagation(); changeImage(this, 1)">&#10095;</button>
                    ` : ''}
                    <button type="button" class="card-icon-btn fav-btn" onclick="event.stopPropagation(); toggleFavorite('${product.id}', '${safeName}', ${product.price}, '${images[0]}')">
                        <img src="photo/liked.png" alt="Fav" class="card-icon">
                    </button>
                </div>

                <div class="product-details">
                    <h3 onclick="goToProductDetail('${product.id}')">${product.name}</h3>
                    
                    <div class="price-container">
                        ${product.oldPrice ? `<span class="old-price">${product.oldPrice} DT</span>` : ''}
                        <span class="price">${product.price} DT</span>
                    </div>

                    <!-- ميزة اختيار الألوان من الصفحة الرئيسية -->
                    ${hasColors ? `
                        <div class="home-color-selector" style="margin: 8px 0;">
                            <span style="font-size: 0.8rem; font-weight: bold; color: #555; display: block; margin-bottom: 4px;">Couleur:</span>
                            <div class="color-swatches-container" style="justify-content: center; gap: 6px; margin: 0;">
                                ${product.colors.map((c, idx) => `
                                    <div class="color-swatch ${idx === 0 ? 'active' : ''}" 
                                         style="background-color: ${c.hex}; width: 22px; height: 22px;" 
                                         title="${c.name}"
                                         onclick="event.stopPropagation(); selectHomeProductColor('${product.id}', ${idx}, this)">
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}

                    ${isOutOfStock ? `
                        <p class="out-of-stock-badge">Rupture de stock</p>
                        <button class="add-to-cart-btn disabled" disabled>Hors Stock</button>
                    ` : product.isCustomizable ? `
                        <button class="add-to-cart-btn" onclick="goToProductDetail('${product.id}')">
                            🎨 Personnaliser
                        </button>
                    ` : `
                        <div style="display: flex; flex-direction: column; gap: 5px; margin-top: 5px;">
                            <button class="add-to-cart-btn" onclick="addDirectToCart('${product.id}', '${safeName}', ${product.price}, '${images[0]}')">
                                🛒 Ajouter au panier
                            </button>
                            <a href="javascript:void(0)" onclick="goToProductDetail('${product.id}')" style="font-size: 0.8rem; color: #888; text-decoration: underline;">Voir le produit</a>
                        </div>
                    `}

                    <div class="admin-buttons" id="admin-btns-${product.id}" style="margin-top: 10px; display: none; gap: 5px; justify-content: center;">
                        <button onclick="editProduct('${product.id}')" style="background: orange; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">Modifier</button>
                        <button onclick="deleteProduct('${product.id}')" style="background: red; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">Supprimer</button>
                    </div>
                </div>
            </div>
        `;
    };

    if (bestGrid && bestSec) {
        if (bestSellers.length > 0) {
            bestGrid.innerHTML = bestSellers.map(createProductCardHTML).join('');
            bestSec.style.display = 'block';
        } else {
            bestSec.style.display = 'none';
        }
    }

    if (newGrid && newSec) {
        if (newArrivals.length > 0) {
            newGrid.innerHTML = newArrivals.map(createProductCardHTML).join('');
            newSec.style.display = 'block';
        } else {
            newSec.style.display = 'none';
        }
    }

    if (otherProducts.length > 0) {
        otherGrid.innerHTML = otherProducts.map(createProductCardHTML).join('');
    } else if (bestSellers.length === 0 && newArrivals.length === 0) {
        otherGrid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; padding: 30px; font-weight: bold; color: #888;">Aucun produit trouvé dans cette catégorie.</p>`;
    } else {
        otherGrid.innerHTML = '';
    }

    auth.onAuthStateChanged((user) => {
        if (user && user.email === ADMIN_EMAIL) {
            document.querySelectorAll('.admin-buttons').forEach(el => el.style.display = 'flex');
        }
    });
}

// دالة تحديد اللون في الصفحة الرئيسية - تعرض كل صور اللون المختار
function selectHomeProductColor(productId, colorIndex, element) {
    const product = allProductsList.find(p => p.id === productId);
    if (!product || !Array.isArray(product.colors)) return;
    const color = product.colors[colorIndex];
    if (!color) return;

    const imgsToShow = Array.isArray(color.imgs) && color.imgs.length > 0
        ? color.imgs
        : (color.img ? [color.img] : []);

    const card = element.closest('.product-card');
    if (card) {
        card.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        element.classList.add('active');

        if (imgsToShow.length > 0) {
            const imageContainer = card.querySelector('.image-container');
            const sliderWrapper = card.querySelector('.slider-wrapper');
            if (sliderWrapper) {
                sliderWrapper.innerHTML = imgsToShow.map((imgSrc, i) => `
                    <img src="${imgSrc}" class="product-img ${i === 0 ? 'active' : ''}" alt="${product.name}">
                `).join('');
            }
            // نظبطو أزرار السابق/التالي حسب عدد صور هذا اللون
            if (imageContainer) {
                imageContainer.querySelectorAll('.slider-btn').forEach(btn => btn.remove());
                if (imgsToShow.length > 1) {
                    imageContainer.insertAdjacentHTML('beforeend', `
                        <button class="slider-btn prev-btn" onclick="event.stopPropagation(); changeImage(this, -1)">&#10094;</button>
                        <button class="slider-btn next-btn" onclick="event.stopPropagation(); changeImage(this, 1)">&#10095;</button>
                    `);
                }
            }
        }
    }
    homeSelectedColors[productId] = { name: color.name, hex: color.hex, imgs: imgsToShow, img: imgsToShow[0] || '' };
}

// دالة الإضافة المباشرة إلى السلة من الصفحة الرئيسية
function addDirectToCart(id, name, price, defaultImg) {
    const selectedColor = homeSelectedColors[id];
    let finalImg = defaultImg;
    let colorName = null;

    if (selectedColor) {
        colorName = selectedColor.name;
        if (selectedColor.img) finalImg = selectedColor.img;
    }

    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // البحث إن كان المنتج بنفس اللون متواجد مسبقاً
    const existingIndex = cart.findIndex(item => item.id === id && item.selectedColor === colorName);

    if (existingIndex > -1) {
        cart[existingIndex].quantity += 1;
    } else {
        cart.push({
            id: id,
            name: name,
            price: parseFloat(price) || 0,
            img: finalImg,
            selectedColor: colorName,
            quantity: 1,
            isCustom: false,
            customDetailsList: []
        });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    updateBadges();
    alert("Produit ajouté au panier avec succès ! ✨");
}

// ==========================================
// 5. Sidebar & Catégories
// ==========================================
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && overlay) {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
    }
}

function filterByCategory(category) {
    selectedCategory = category;
    const titleEl = document.getElementById('page-category-title');
    if (titleEl) {
        titleEl.textContent = category === 'all' ? '🛍️ Nos Créations' : `Catégorie: ${category.charAt(0).toUpperCase() + category.slice(1)}`;
    }
    renderFilteredProducts();
    toggleSidebar();
}

// ==========================================
// 6. Gestion des Couleurs (Admin)
// ==========================================
function addAdminColorInput(colorData = { name: '', hex: '#EE80B5', imgs: [] }) {
    const list = document.getElementById('admin-colors-list');
    if (!list) return;

    // توافق مع الألوان القديمة اللي كانت مخزنة بصورة وحدة (img) بدل array (imgs)
    const existingImgs = Array.isArray(colorData.imgs) && colorData.imgs.length > 0
        ? colorData.imgs
        : (colorData.img ? [colorData.img] : []);

    const div = document.createElement('div');
    div.className = 'admin-color-row';
    div.style.cssText = "display: flex; gap: 8px; align-items: center; background: #fafafa; padding: 8px; border-radius: 6px; border: 1px dashed #ccc; flex-wrap: wrap;";

    div.innerHTML = `
        <input type="text" class="color-name-input" placeholder="Nom du couleur (ex: Rose)" value="${colorData.name || ''}" style="flex: 1; min-width: 120px; padding: 6px; border: 1px solid #ccc; border-radius: 4px;">
        <input type="color" class="color-hex-input" value="${colorData.hex || '#EE80B5'}" style="width: 40px; height: 32px; border: none; cursor: pointer; border-radius: 4px;">
        <input type="file" class="color-img-input" accept="image/*" multiple style="flex: 1; min-width: 150px; font-size: 0.8rem;">
        <div class="existing-color-imgs" data-imgs='${JSON.stringify(existingImgs).replace(/'/g, "&apos;")}' style="display: flex; gap: 4px;">
            ${existingImgs.map(img => `<img src="${img}" style="width: 32px; height: 32px; object-fit: cover; border-radius: 4px;">`).join('')}
        </div>
        <button type="button" onclick="this.parentElement.remove()" style="background: red; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">✕</button>
    `;

    list.appendChild(div);
}

// ترجع null إذا كان في لون بلا صورة (خطأ)، وإلا ترجع array الألوان الصحيحة
async function collectColorsData() {
    const colorRows = document.querySelectorAll('.admin-color-row');
    let colors = [];

    for (let row of colorRows) {
        const name = row.querySelector('.color-name-input').value.trim();
        const hex = row.querySelector('.color-hex-input').value;
        const imgInput = row.querySelector('.color-img-input');
        const existingImgsContainer = row.querySelector('.existing-color-imgs');

        let imgsArray = [];
        if (existingImgsContainer && existingImgsContainer.dataset.imgs) {
            try {
                imgsArray = JSON.parse(existingImgsContainer.dataset.imgs.replace(/&apos;/g, "'"));
            } catch (e) {
                imgsArray = [];
            }
        }

        // إذا الأدمن اختار صور جديدة، تبدل القديمة بالكامل
        if (imgInput && imgInput.files && imgInput.files.length > 0) {
            imgsArray = [];
            for (let i = 0; i < imgInput.files.length; i++) {
                const base64 = await convertFileToBase64(imgInput.files[i]);
                imgsArray.push(base64);
            }
        }

        // إذا الأدمن دخل اسم لون، لازم إجباريًا يحط صورة وحدة على الأقل معاه
        if (name && imgsArray.length === 0) {
            alert(`⚠️ اللون "${name}" محتاج صورة وحدة على الأقل. زيد صورة أو احذف هذا اللون.`);
            return null;
        }

        if (name || imgsArray.length > 0) {
            // نخزنو imgs (array) + img (أول صورة) للتوافق مع أجزاء الكود القديمة
            colors.push({ name, hex, imgs: imgsArray, img: imgsArray[0] || '' });
        }
    }
    return colors;
}

// ==========================================
// 7. Formulaire Admin
// ==========================================
function setupProductForm() {
    const productForm = document.getElementById('product-form');
    if (!productForm) return;

    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('product-id').value;
        const name = document.getElementById('prod-name').value;
        const price = parseFloat(document.getElementById('prod-price').value);
        const oldPriceInput = document.getElementById('prod-old-price').value;
        const oldPrice = oldPriceInput ? parseFloat(oldPriceInput) : null;
        const description = document.getElementById('prod-description').value;
        const outOfStock = document.getElementById('prod-out-of-stock').checked;
        const bestSeller = document.getElementById('prod-best-seller').checked;
        const isNew = document.getElementById('prod-is-new').checked;
        const isCustomizable = document.getElementById('prod-is-customizable').checked;
        const imgInput = document.getElementById('prod-img');

        const selectedCategories = Array.from(document.querySelectorAll('input[name="prod-categories"]:checked')).map(cb => cb.value);
        
        let imgs = [];

        if (imgInput && imgInput.files && imgInput.files.length > 0) {
            for (let i = 0; i < imgInput.files.length; i++) {
                const base64 = await convertFileToBase64(imgInput.files[i]);
                imgs.push(base64);
            }
        }

        const colors = await collectColorsData();
        if (colors === null) return; // توقف الحفظ إذا كان في لون بلا صورة أو صورة زايدة

        const productData = { 
            name, 
            price, 
            oldPrice: oldPrice || null,
            description: description || '',
            categories: selectedCategories,
            outOfStock: outOfStock,
            bestSeller: bestSeller,
            isNew: isNew,
            isCustomizable: isCustomizable,
            colors: colors
        };

        if (imgs.length > 0) {
            productData.imgs = imgs;
            productData.img = imgs[0];
        }

        try {
            if (id) {
                await db.collection("products").doc(id).update(productData);
                alert("Produit modifié avec succès !");
            } else {
                if (imgs.length === 0 && colors.length === 0) {
                    alert("Veuillez choisir au moins une image ou un couleur !");
                    return;
                }
                await db.collection("products").add(productData);
                alert("Produit ajouté avec succès !");
            }
            
            resetAdminForm();

        } catch (error) {
            console.error("Erreur Firebase: ", error);
            alert("Erreur lors de l'enregistrement !");
        }
    });
}

function editProduct(id) {
    const product = allProductsList.find(p => p.id === id);
    if (!product) return;

    document.getElementById('product-id').value = product.id;
    document.getElementById('prod-name').value = product.name;
    document.getElementById('prod-price').value = product.price;
    document.getElementById('prod-old-price').value = product.oldPrice || '';
    document.getElementById('prod-description').value = product.description || '';
    document.getElementById('prod-out-of-stock').checked = product.outOfStock || false;
    document.getElementById('prod-best-seller').checked = product.bestSeller || false;
    document.getElementById('prod-is-new').checked = product.isNew || false;
    document.getElementById('prod-is-customizable').checked = product.isCustomizable || false;

    const checkboxes = document.querySelectorAll('input[name="prod-categories"]');
    checkboxes.forEach(cb => {
        cb.checked = product.categories ? product.categories.includes(cb.value) : false;
    });

    const colorsList = document.getElementById('admin-colors-list');
    if (colorsList) {
        colorsList.innerHTML = '';
        if (Array.isArray(product.colors) && product.colors.length > 0) {
            product.colors.forEach(c => addAdminColorInput(c));
        }
    }

    const adminPanel = document.getElementById('admin-panel');
    if (adminPanel) {
        adminPanel.scrollIntoView({ behavior: 'smooth' });
    }
}

function resetAdminForm() {
    const form = document.getElementById('product-form');
    if (form) form.reset();

    if (document.getElementById('product-id')) document.getElementById('product-id').value = "";
    if (document.getElementById('admin-colors-list')) document.getElementById('admin-colors-list').innerHTML = "";
}

function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 600;
                const scaleSize = MAX_WIDTH / img.width;
                
                if (img.width > MAX_WIDTH) {
                    canvas.width = MAX_WIDTH;
                    canvas.height = img.height * scaleSize;
                } else {
                    canvas.width = img.width;
                    canvas.height = img.height;
                }

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
                resolve(compressedBase64);
            };
            img.onerror = (error) => reject(error);
        };
        reader.onerror = (error) => reject(error);
    });
}

function deleteProduct(id) {
    if (confirm("Voulez-vous vraiment supprimer ce produit ?")) {
        db.collection("products").doc(id).delete();
    }
}

// ==========================================
// 8. Recherche de produits
// ==========================================
function filterProducts() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const cards = document.querySelectorAll('.product-card');

    cards.forEach(card => {
        const title = card.querySelector('h3').textContent.toLowerCase();
        card.style.display = title.includes(query) ? 'flex' : 'none';
    });
}

// ==========================================
// 9. Page de Détails & Color Swatches
// ==========================================
function renderColorSwatches(colors, defaultImg) {
    if (!Array.isArray(colors) || colors.length === 0) return '';

    selectedColorObject = { ...colors[0], imgs: (Array.isArray(colors[0].imgs) && colors[0].imgs.length > 0) ? colors[0].imgs : (colors[0].img ? [colors[0].img] : [defaultImg]) };

    return `
        <div style="margin: 15px 0;">
            <label style="font-weight: bold; display: block; margin-bottom: 5px;">
                Couleur: <span id="color-title-display" class="selected-color-name">${colors[0].name}</span>
            </label>
            <div class="color-swatches-container">
                ${colors.map((c, index) => `
                    <div class="color-swatch ${index === 0 ? 'active' : ''}" 
                         style="background-color: ${c.hex};" 
                         title="${c.name}"
                         onclick="selectProductColor(${index})">
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function selectProductColor(colorIndex) {
    const product = currentDetailProduct;
    if (!product || !Array.isArray(product.colors)) return;
    const color = product.colors[colorIndex];
    if (!color) return;

    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.color-swatches-container .color-swatch')[colorIndex]?.classList.add('active');

    const titleEl = document.getElementById('color-title-display');
    if (titleEl) titleEl.textContent = color.name;

    const imgsToShow = Array.isArray(color.imgs) && color.imgs.length > 0
        ? color.imgs
        : (color.img ? [color.img] : []);

    if (imgsToShow.length > 0) {
        // تبديل صور الغاليري الرئيسية بصور اللون المختار
        const gallery = document.querySelector('.detail-gallery');
        const sliderWrapper = gallery ? gallery.querySelector('.slider-wrapper') : null;
        if (sliderWrapper) {
            sliderWrapper.innerHTML = imgsToShow.map((imgSrc, i) => `
                <img src="${imgSrc}" class="product-img ${i === 0 ? 'active' : ''} main-detail-img" alt="${product.name}">
            `).join('');
        }

        // تحديث/إخفاء أزرار السابق-التالي حسب عدد صور هذا اللون
        const imageContainer = gallery ? gallery.querySelector('.image-container') : null;
        if (imageContainer) {
            imageContainer.querySelectorAll('.slider-btn').forEach(btn => btn.remove());
            if (imgsToShow.length > 1) {
                imageContainer.insertAdjacentHTML('beforeend', `
                    <button class="slider-btn prev-btn" onclick="changeImage(this, -1)">&#10094;</button>
                    <button class="slider-btn next-btn" onclick="changeImage(this, 1)">&#10095;</button>
                `);
            }
        }

        // تحديث الـ thumbnails تحت الصورة الرئيسية
        const thumbsContainer = gallery ? gallery.querySelector('.thumbnails-container') : null;
        if (thumbsContainer) {
            if (imgsToShow.length > 1) {
                thumbsContainer.innerHTML = imgsToShow.map((imgSrc, index) => `
                    <img src="${imgSrc}" class="thumbnail-img ${index === 0 ? 'active' : ''}" alt="Thumbnail ${index + 1}" onclick="selectDetailImage(this, ${index})">
                `).join('');
            } else {
                thumbsContainer.innerHTML = '';
            }
        }
    }

    selectedColorObject = { name: color.name, hex: color.hex, imgs: imgsToShow, img: imgsToShow[0] || '' };
}

function loadProductDetails() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');
    const detailContainer = document.getElementById('product-detail-card');

    if (!productId || !detailContainer) return;

    db.collection("products").doc(productId).get().then((doc) => {
        if (doc.exists) {
            const product = { id: doc.id, ...doc.data() };
            currentDetailProduct = product; // نخزنو المنتج باش تلقاه selectProductColor
            const images = Array.isArray(product.imgs) && product.imgs.length > 0 
                ? product.imgs 
                : [product.img || 'photo/logobg.png'];
            
            const safeName = (product.name || '').replace(/'/g, "\\'");
            const categoriesText = Array.isArray(product.categories) && product.categories.length > 0 
                ? product.categories.join(', ') 
                : '';
            const isCustom = product.isCustomizable || false;

            detailContainer.innerHTML = `
                <div class="detail-gallery">
                    <div class="image-container" style="width: 100%; position: relative;">
                        <div class="slider-wrapper">
                            ${images.map((imgSrc, index) => `
                                <img src="${imgSrc}" class="product-img ${index === 0 ? 'active' : ''} main-detail-img" alt="${product.name}">
                            `).join('')}
                        </div>
                        ${images.length > 1 ? `
                            <button class="slider-btn prev-btn" onclick="changeImage(this, -1)">&#10094;</button>
                            <button class="slider-btn next-btn" onclick="changeImage(this, 1)">&#10095;</button>
                        ` : ''}

                        <button type="button" class="card-icon-btn fav-btn" style="position: absolute; top: 12px; right: 12px; background: rgba(255,255,255,0.85); border: none; border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,0.15);" onclick="event.stopPropagation(); toggleFavorite('${doc.id}', '${safeName}', ${product.price}, '${images[0]}')">
                            <img src="photo/liked.png" alt="Fav" style="width: 20px; height: 20px; object-fit: contain;">
                        </button>
                    </div>

                    ${images.length > 1 ? `
                        <div class="thumbnails-container">
                            ${images.map((imgSrc, index) => `
                                <img src="${imgSrc}" 
                                     class="thumbnail-img ${index === 0 ? 'active' : ''}" 
                                     alt="Thumbnail ${index + 1}" 
                                     onclick="selectDetailImage(this, ${index})">
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                
                <div class="detail-info">
                    <h2>${product.name}</h2>
                    ${categoriesText ? `<p style="color: #888; font-size: 0.9rem;">Catégories: <strong>${categoriesText}</strong></p>` : ''}
                    
                    <div>
                        ${product.oldPrice ? `<span class="old-price">${product.oldPrice} DT</span>` : ''}
                        <span class="current-price">${product.price} DT</span>
                    </div>

                    ${renderColorSwatches(product.colors, images[0])}
                    
                    <div class="product-description-box" style="margin: 15px 0; background: #fff5fa; padding: 15px; border-radius: 8px; border-left: 4px solid #EE80B5;">
                        <h4 style="color: #EE80B5; margin-bottom: 5px;">Description:</h4>
                        <p style="color: #555; line-height: 1.5; white-space: pre-line;">${product.description || 'Aucune description disponible pour ce produit.'}</p>
                    </div>

                    <div style="margin-bottom: 15px; display: flex; align-items: center; gap: 10px;">
                        <label><strong>Quantité :</strong></label>
                        <input type="number" id="product-qty" value="${isCustom ? 2 : 1}" min="${isCustom ? 2 : 1}" style="width: 60px; padding: 5px; text-align: center; border-radius: 5px; border: 1px solid #ccc;" onchange="renderCustomizationPanels(${isCustom})">
                    </div>

                    ${isCustom ? `
                        <div id="customization-container" style="background: #fff; padding: 15px; border: 1px solid #EE80B5; border-radius: 10px; margin-bottom: 15px;">
                            <h4 style="color: #EE80B5; margin-bottom: 5px;">🎨 Personnalisation des Keychains :</h4>
                            <p style="font-size: 0.85rem; color: #666; margin-bottom: 12px;">⚠️ Minimum 2 pièces requises.</p>
                            <div id="keychains-panels-list"></div>
                        </div>
                    ` : ''}

                    ${product.outOfStock ? '<p class="out-of-stock-badge">Rupture de stock</p>' : ''}
                    
                    <button class="add-to-cart-btn" ${product.outOfStock ? 'disabled' : ''} onclick="addCustomToCart('${doc.id}', '${safeName}', ${product.price}, '${images[0]}', ${isCustom})">
                        ${product.outOfStock ? 'Hors Stock' : 'Ajouter au panier'}
                    </button>
                </div>
            `;

            if (isCustom) {
                renderCustomizationPanels(true);
            }

            loadSuggestedProducts(productId);
        }
    }).catch((error) => {
        console.error("Erreur détails: ", error);
    });
}

function renderCustomizationPanels(isCustom) {
    if (!isCustom) return;

    const qtyInput = document.getElementById('product-qty');
    const container = document.getElementById('keychains-panels-list');

    if (!qtyInput || !container) return;

    let qty = parseInt(qtyInput.value) || 2;
    if (qty < 2) {
        qty = 2;
        qtyInput.value = 2;
    }

    let html = "";
    for (let i = 1; i <= qty; i++) {
        html += `
            <div class="keychain-option-item" style="background: #fafafa; padding: 12px; border-radius: 8px; border: 1px dashed #EE80B5; margin-bottom: 12px;">
                <h5 style="color: #EE80B5; margin-bottom: 8px; font-size: 0.95rem;">🔑 Keychain #${i} :</h5>
                
                <div style="margin-bottom: 8px;">
                    <label style="font-size: 0.85rem; font-weight: bold; display: block; margin-bottom: 3px;">Forme du Keychain * :</label>
                    <select class="custom-shape" style="width: 100%; padding: 6px; border-radius: 5px; border: 1px solid #ccc; background: white;">
                        <option value="Rectangle">Rectangulaire (مستطيل)</option>
                        <option value="Heart">En Cœur (قلب)</option>
                    </select>
                </div>

                <div style="margin-bottom: 8px;">
                    <label style="font-size: 0.85rem; font-weight: bold; display: block; margin-bottom: 3px;">Photo Face * :</label>
                    <input type="file" class="custom-front-img" accept="image/*" style="width: 100%;">
                </div>

                <div>
                    <label style="font-size: 0.85rem; font-weight: bold; display: block; margin-bottom: 2px;">Photo Dos :</label>
                    <small style="display:block; color: #777; margin-bottom: 4px;">(Si vide, la photo Face sera réutilisée)</small>
                    <input type="file" class="custom-back-img" accept="image/*" style="width: 100%;">
                </div>
            </div>
        `;
    }

    container.innerHTML = html;
}

function selectDetailImage(thumbElement, targetIndex) {
    const container = thumbElement.closest('.detail-gallery');
    const images = container.querySelectorAll('.product-img');
    const thumbnails = container.querySelectorAll('.thumbnail-img');

    images.forEach(img => img.classList.remove('active'));
    thumbnails.forEach(thumb => thumb.classList.remove('active'));

    if (images[targetIndex]) images[targetIndex].classList.add('active');
    thumbElement.classList.add('active');
}

// ==========================================
// 10. Produits Suggérés
// ==========================================
function loadSuggestedProducts(currentProductId = null) {
    const suggestedGrid = document.getElementById('suggested-products-grid');
    if (!suggestedGrid) return;

    db.collection("products").get().then((querySnapshot) => {
        let productsList = [];
        querySnapshot.forEach((doc) => {
            if (doc.id !== currentProductId) {
                productsList.push({ id: doc.id, ...doc.data() });
            }
        });

        if (productsList.length === 0) {
            suggestedGrid.innerHTML = "<p style='grid-column: 1/-1; text-align: center; color: #888;'>Aucun autre produit suggéré pour le moment.</p>";
            return;
        }

        const shuffled = [...productsList].sort(() => 0.5 - Math.random()).slice(0, 4);
        let html = "";

        shuffled.forEach(product => {
            const images = Array.isArray(product.imgs) && product.imgs.length > 0 
                ? product.imgs 
                : [product.img || 'photo/logobg.png'];
            const safeName = (product.name || '').replace(/'/g, "\\'");

            html += `
                <div class="product-card">
                    <div class="image-container" onclick="goToProductDetail('${product.id}')">
                        <div class="slider-wrapper">
                            ${images.map((imgSrc, index) => `
                                <img src="${imgSrc}" class="product-img ${index === 0 ? 'active' : ''}" alt="${product.name}">
                            `).join('')}
                        </div>
                        ${images.length > 1 ? `
                            <button class="slider-btn prev-btn" onclick="event.stopPropagation(); changeImage(this, -1)">&#10094;</button>
                            <button class="slider-btn next-btn" onclick="event.stopPropagation(); changeImage(this, 1)">&#10095;</button>
                        ` : ''}

                        <button type="button" class="card-icon-btn fav-btn" onclick="event.stopPropagation(); toggleFavorite('${product.id}', '${safeName}', ${product.price}, '${images[0]}')">
                            <img src="photo/liked.png" alt="Fav" class="card-icon">
                        </button>
                    </div>
                    <div class="product-details">
                        <h3 onclick="goToProductDetail('${product.id}')">${product.name}</h3>
                        <p class="price">${product.price} DT</p>
                        <button class="add-to-cart-btn" ${product.outOfStock ? 'disabled' : ''} onclick="goToProductDetail('${product.id}')">
                            ${product.outOfStock ? 'Hors Stock' : 'Voir le produit'}
                        </button>
                    </div>
                </div>
            `;
        });

        suggestedGrid.innerHTML = html;
    });
}

// ==========================================
// 11. Gestion du Panier & الإرسال المباشر للإيميل
// ==========================================
async function addCustomToCart(id, name, price, defaultImg, isCustom) {
    const qtyInput = document.getElementById('product-qty');
    const quantity = parseInt(qtyInput ? qtyInput.value : 1);

    if (isCustom && quantity < 2) {
        alert("⚠️ Le minimum de commande pour les keychains personnalisés est de 2 pièces !");
        return;
    }

    let customDetailsList = [];

    if (isCustom) {
        const panels = document.querySelectorAll('.keychain-option-item');

        for (let i = 0; i < panels.length; i++) {
            const shapeSelect = panels[i].querySelector('.custom-shape');
            const frontInput = panels[i].querySelector('.custom-front-img');
            const backInput = panels[i].querySelector('.custom-back-img');

            if (!frontInput || !frontInput.files[0]) {
                alert(`⚠️ Veuillez télécharger au moins l'image Face pour le Keychain #${i + 1} !`);
                return;
            }

            const shape = shapeSelect ? shapeSelect.value : 'Rectangle';
            const frontImgBase64 = await convertFileToBase64(frontInput.files[0]);
            let backImgBase64 = frontImgBase64;

            if (backInput && backInput.files[0]) {
                backImgBase64 = await convertFileToBase64(backInput.files[0]);
            }

            customDetailsList.push({
                index: i + 1,
                shape: shape,
                frontImg: frontImgBase64,
                backImg: backImgBase64
            });
        }
    }

    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    cart.push({
        id: id,
        name: name,
        price: parseFloat(price) || 0,
        img: selectedColorObject && selectedColorObject.img ? selectedColorObject.img : defaultImg,
        selectedColor: selectedColorObject ? selectedColorObject.name : null,
        quantity: quantity,
        isCustom: isCustom,
        customDetailsList: customDetailsList
    });

    localStorage.setItem('cart', JSON.stringify(cart));
    updateBadges();
    alert("Produit ajouté au panier avec succès ! ✨");
}

function displayCartItems() {
    const cartItemsContainer = document.getElementById('cart-items');
    const subtotalEl = document.getElementById('subtotal-price');
    const shippingEl = document.getElementById('shipping-price');
    const totalEl = document.getElementById('total-price');
    const checkoutContainer = document.getElementById('checkout-form-container');

    if (!cartItemsContainer) return;

    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = "<p style='padding: 20px; text-align: center;'>Votre panier est vide.</p>";
        if (subtotalEl) subtotalEl.textContent = "0 DT";
        if (shippingEl) shippingEl.textContent = "0 DT";
        if (totalEl) totalEl.textContent = "0 DT";
        if (checkoutContainer) checkoutContainer.style.display = 'none';
        return;
    }

    if (checkoutContainer) checkoutContainer.style.display = 'block';

    let subtotal = 0;
    let html = "";

    cart.forEach((item, index) => {
        const itemPrice = parseFloat(item.price) || 0;
        const qty = item.quantity || 1;
        const itemTotal = itemPrice * qty;
        subtotal += itemTotal;

        html += `
            <div class="cart-item" style="border-bottom: 1px solid #eee; padding-bottom: 15px;">
                <img src="${item.img}" alt="${item.name}">
                <div style="flex: 1;">
                    <h4>${item.name} (x${qty})</h4>
                    ${item.selectedColor ? `<p style="font-size: 0.85rem; color: #EE80B5;"><strong>Couleur :</strong> ${item.selectedColor}</p>` : ''}
                    <p>Prix unitaire: ${itemPrice.toFixed(2)} DT</p>
                    <p><strong>Sous-total : ${itemTotal.toFixed(2)} DT</strong></p>

                    ${item.isCustom && item.customDetailsList && item.customDetailsList.length > 0 ? `
                        <div style="background: #fff5fa; padding: 10px; border-radius: 6px; margin-top: 8px; font-size: 0.85rem; border-left: 3px solid #EE80B5;">
                            <p style="color: #EE80B5; font-weight: bold; margin-bottom: 8px;">🎨 Personnalisations (${item.customDetailsList.length} Keychains) :</p>
                            
                            ${item.customDetailsList.map(kc => `
                                <div style="margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px dashed #ffd1e8;">
                                    <p style="margin: 0; font-weight: bold; color: #444;">Keychain #${kc.index} - Forme: <span style="color: #EE80B5;">${kc.shape}</span></p>
                                    <div style="display: flex; gap: 10px; margin-top: 4px;">
                                        <div>
                                            <small style="display:block; color:#666;">Face :</small>
                                            <img src="${kc.frontImg}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px; border: 1px solid #ddd;">
                                        </div>
                                        <div>
                                            <small style="display:block; color:#666;">Dos :</small>
                                            <img src="${kc.backImg}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px; border: 1px solid #ddd;">
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                <button class="remove-btn" onclick="removeFromCart(${index})">✕</button>
            </div>
        `;
    });

    cartItemsContainer.innerHTML = html;

    const shipping = subtotal >= 120 ? 0 : 7;
    const total = subtotal + shipping;

    if (subtotalEl) subtotalEl.textContent = `${subtotal.toFixed(2)} DT`;
    if (shippingEl) shippingEl.textContent = shipping === 0 ? "Gratuit 🎉" : `${shipping} DT`;
    if (totalEl) totalEl.textContent = `${total.toFixed(2)} DT`;
}

function removeFromCart(index) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    displayCartItems();
    updateBadges();
}

async function saveOrderToFirebaseBeforeSubmit(event) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        event.preventDefault();
        alert("Votre panier est vide !");
        return;
    }

    const clientName = document.getElementById('client-name').value.trim();
    const clientPhone = document.getElementById('client-phone').value.trim();
    const clientState = document.getElementById('client-state').value;
    const clientAddress = document.getElementById('client-address').value.trim();

    let subtotal = 0;
    let orderSummaryText = "";

    cart.forEach((item, index) => {
        const itemPrice = parseFloat(item.price) || 0;
        const qty = item.quantity || 1;
        const itemTotal = itemPrice * qty;
        subtotal += itemTotal;

        orderSummaryText += `[${index + 1}] ${item.name} (x${qty}) = ${itemTotal.toFixed(2)} DT`;
        if (item.selectedColor) {
            orderSummaryText += ` | Couleur: ${item.selectedColor}`;
        }
        orderSummaryText += `\n`;

        if (item.isCustom && item.customDetailsList) {
            item.customDetailsList.forEach(kc => {
                orderSummaryText += `   -> Keychain #${kc.index} | Forme: ${kc.shape}\n`;
            });
        }
    });

    const shipping = subtotal >= 120 ? 0 : 7;
    const total = subtotal + shipping;
    orderSummaryText += `-----------------------\nFrais de livraison: ${shipping} DT\nTOTAL: ${total.toFixed(2)} DT`;

    const hiddenField = document.getElementById('email-cart-details');
    if (hiddenField) {
        hiddenField.value = orderSummaryText;
    }

    try {
        await db.collection("orders").add({
            clientInfo: { name: clientName, phone: clientPhone, state: clientState, address: clientAddress },
            items: cart,
            totalPrice: total,
            createdAt: new Date(),
            status: "Nouveau"
        });
    } catch (e) {
        console.error("Firebase backup error:", e);
    }

    localStorage.removeItem('cart');
}

// ==========================================
// 12. Gestion des Favoris
// ==========================================
function toggleFavorite(id, name, price, img) {
    let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
    const index = favorites.findIndex(item => item.id === id);

    if (index > -1) {
        favorites.splice(index, 1);
        alert("Retiré des favoris !");
    } else {
        favorites.push({ id, name, price: parseFloat(price) || 0, img });
        alert("Ajouté aux favoris !");
    }

    localStorage.setItem('favorites', JSON.stringify(favorites));
    updateBadges();

    if (window.location.pathname.includes('favorites.html')) {
        displayFavoritesItems();
    }
}

function displayFavoritesItems() {
    const favContainer = document.getElementById('favorites-grid');
    if (!favContainer) return;

    let favorites = JSON.parse(localStorage.getItem('favorites')) || [];

    if (favorites.length === 0) {
        favContainer.innerHTML = "<p style='padding: 20px; text-align: center; grid-column: 1/-1;'>Aucun produit dans vos favoris.</p>";
        return;
    }

    let html = "";
    favorites.forEach(item => {
        const safeName = (item.name || '').replace(/'/g, "\\'");
        html += `
            <div class="product-card">
                <div class="image-container">
                    <img src="${item.img}" class="product-img active" alt="${item.name}">
                    <button class="card-icon-btn fav-btn" onclick="toggleFavorite('${item.id}', '${safeName}', ${item.price}, '${item.img}')">
                        <img src="photo/liked.png" alt="Fav" class="card-icon">
                    </button>
                </div>
                <div class="product-details">
                    <h3>${item.name}</h3>
                    <p class="price">${item.price} DT</p>
                    <button class="add-to-cart-btn" onclick="goToProductDetail('${item.id}')">
                        Voir le produit
                    </button>
                </div>
            </div>
        `;
    });

    favContainer.innerHTML = html;
}

// ==========================================
// 13. Utilitaires
// ==========================================
function updateBadges() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    let favorites = JSON.parse(localStorage.getItem('favorites')) || [];

    const cartBadge = document.querySelector('.cart-badge');
    const favBadge = document.querySelector('.fav-badge');

    if (cartBadge) {
        cartBadge.textContent = cart.length;
        cartBadge.style.display = cart.length > 0 ? 'inline-block' : 'none';
    }

    if (favBadge) {
        favBadge.textContent = favorites.length;
        favBadge.style.display = favorites.length > 0 ? 'inline-block' : 'none';
    }
}

function goToProductDetail(id) {
    window.location.href = `product-detail.html?id=${id}`;
}

function changeImage(button, direction) {
    const card = button.closest('.product-card') || button.closest('.detail-gallery');
    const images = card.querySelectorAll('.product-img');
    let activeIndex = Array.from(images).findIndex(img => img.classList.contains('active'));

    images[activeIndex].classList.remove('active');
    activeIndex = (activeIndex + direction + images.length) % images.length;
    images[activeIndex].classList.add('active');
}

auth.onAuthStateChanged((user) => {
    const modal = document.getElementById('welcome-modal');
    if (!user) {
        if (modal) modal.style.display = 'flex';
    } else {
        if (modal) modal.style.display = 'none';
    }
});