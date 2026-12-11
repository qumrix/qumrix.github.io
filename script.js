
/* ==========================================
   QUMRIX — DIGITAL RESTAURANT MENU
   Demo owner PIN: 2468
   Demo only — not secure for commercial use.
========================================== */
const QX_ORDER_API ="https://script.google.com/macros/s/AKfycbwatI_PSac2eZ-HGD65daWG2EVku6ORty_ajQRCKi8aiJUUDAqAy0ePOe9nY4DTiwOVFA/exec";
const STORAGE_KEY = "saffronStoneMenu_v2";
const RESTAURANT_KEY = "qumrix_restaurant_settings_v1";
const OWNER_PIN = "2468";

const $ = selector => document.querySelector(selector);

let activeCategory = "All";
let ownerMode = false;
let toastTimer = null;

/* ==========================================
   STARTER MENU
========================================== */

const starterMenu = [
  {id:"dish-1",name:"Special Tibs",category:"Ethiopian",price:480,description:"Tender pieces of beef sautéed with onions, peppers and traditional spices.",image:"",soldOut:false},
  {id:"dish-2",name:"Doro Wot",category:"Ethiopian",price:420,description:"Traditional Ethiopian chicken stew served with injera.",image:"",soldOut:false},
  {id:"dish-3",name:"Shiro",category:"Ethiopian",price:220,description:"A comforting Ethiopian chickpea stew seasoned with berbere.",image:"",soldOut:false},
  {id:"dish-4",name:"Kitfo",category:"Ethiopian",price:550,description:"A classic Ethiopian dish prepared with seasoned minced beef.",image:"",soldOut:false},
  {id:"dish-5",name:"Firfir",category:"Breakfast",price:180,description:"Injera pieces mixed with a flavourful traditional sauce.",image:"",soldOut:false},
  {id:"dish-6",name:"Chechebsa",category:"Breakfast",price:200,description:"Pieces of flatbread mixed with spiced butter and berbere.",image:"",soldOut:false},
  {id:"dish-7",name:"Special Tea",category:"Drinks",price:65,description:"Freshly prepared hot tea with a fragrant blend of spices.",image:"",soldOut:false},
  {id:"dish-8",name:"Fresh Mango Juice",category:"Drinks",price:120,description:"A refreshing juice made with mango.",image:"",soldOut:false},
  {id:"dish-9",name:"Macchiato",category:"Drinks",price:90,description:"A freshly prepared Ethiopian-style macchiato.",image:"",soldOut:false},
  {id:"dish-10",name:"Avocado Juice",category:"Drinks",price:150,description:"A creamy and refreshing avocado drink.",image:"",soldOut:false},
  {id:"dish-11",name:"Fruit Salad",category:"Desserts",price:180,description:"A colourful mix of fresh seasonal fruits.",image:"",soldOut:false},
  {id:"dish-12",name:"Chocolate Cake",category:"Desserts",price:160,description:"A soft slice of chocolate cake.",image:"",soldOut:false},
  {id:"dish-13",name:"Classic Beef Burger",category:"International",price:450,description:"A juicy beef burger with fresh vegetables and special sauce.",image:"",soldOut:false},
  {id:"dish-14",name:"Chicken Alfredo",category:"International",price:380,description:"Creamy pasta served with tender chicken.",image:"",soldOut:false},
  {id:"dish-15",name:"Italian Pizza",category:"International",price:500,description:"A delicious pizza topped with cheese and fresh ingredients.",image:"",soldOut:false},
  {id:"dish-16",name:"Crispy Fried Chicken",category:"International",price:350,description:"Crispy golden chicken served with a tasty side.",image:"",soldOut:false}
];

/* ==========================================
   LOAD AND SAVE MENU
========================================== */

function loadMenu() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        let migrated = parsed.map(dish => ({
          ...dish,
          category: dish.category === "Main dishes"
            ? "Ethiopian"
            : dish.category
        }));

        const existingNames = new Set(
          migrated.map(dish => String(dish.name).toLowerCase())
        );

        starterMenu.forEach(dish => {
          if (
            dish.category === "International" &&
            !existingNames.has(dish.name.toLowerCase())
          ) {
            migrated.push({...dish});
          }
        });

        return migrated;
      }
    }
  } catch (error) {
    console.error("Menu loading error:", error);
  }

  return starterMenu.map(dish => ({...dish}));
}

let menu = loadMenu();

function saveMenu() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(menu));
    return true;
  } catch (error) {
    showToast("Storage is full. Try a smaller photo.");
    console.error(error);
    return false;
  }
}

/* ==========================================
   GENERAL HELPERS
========================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatPrice(price) {
  return new Intl.NumberFormat("en-ET", {
    maximumFractionDigits: 0
  }).format(Number(price) || 0) + " ETB";
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

function openModal(id) {
  const modal = $("#" + id);
  if (!modal) return;

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal(id) {
  const modal = $("#" + id);
  if (!modal) return;

  modal.classList.add("hidden");

  if (!document.querySelector(".modal:not(.hidden)")) {
    document.body.style.overflow = "";
  }
}

function safeImage(url) {
  if (typeof url !== "string") return "";

  if (url.startsWith("data:image/")) return url;

  try {
    const parsed = new URL(url);

    return ["https:", "http:"].includes(parsed.protocol)
      ? parsed.href
      : "";
  } catch {
    return "";
  }
}

/* ==========================================
   IMAGE COMPRESSION
========================================== */

function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select an image."));
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      reject(new Error("Choose a photo under 8 MB."));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const scale = Math.min(
          1,
          900 / Math.max(img.width, img.height)
        );

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Could not process image."));
          return;
        }

        context.drawImage(
          img, 0, 0, canvas.width, canvas.height
        );

        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };

      img.onerror = () => reject(new Error("Could not read photo."));
      img.src = reader.result;
    };

    reader.onerror = () => reject(new Error("Could not load photo."));
    reader.readAsDataURL(file);
  });
}

/* ==========================================
   RESTAURANT SETTINGS
========================================== */

const defaultRestaurant = {
  name: "QUMRIX",
  phone: "",
  location: "Wolaita Sodo, Ethiopia",
  hours: "",
  about: "We believe good food brings people together. Thank you for visiting our menu.",
  logo: ""
};

function loadRestaurantSettings() {
  try {
    const saved = localStorage.getItem(RESTAURANT_KEY);

    if (saved) {
      return {
        ...defaultRestaurant,
        ...JSON.parse(saved)
      };
    }
  } catch (error) {
    console.error("Restaurant settings loading error:", error);
  }

  return {...defaultRestaurant};
}

let restaurantSettings = loadRestaurantSettings();

function applyRestaurantSettings() {
  $("#restaurantName").textContent = restaurantSettings.name;
  $("#footerName").textContent = restaurantSettings.name;

  const locationText = document.querySelector(
    ".hero-meta span:last-child"
  );

  if (locationText) {
    locationText.textContent = restaurantSettings.location;
  }

  const aboutHeading = document.querySelector(".about-card h2");
  const aboutText = document.querySelector(".about-card p");

  if (aboutHeading) {
    aboutHeading.textContent =
      `Welcome to ${restaurantSettings.name}`;
  }

  if (aboutText) {
    aboutText.textContent = restaurantSettings.about;
  }

  const brandMark = $(".brand-mark");

  if (brandMark) {
    const logo = safeImage(restaurantSettings.logo);

    if (logo) {
      brandMark.innerHTML = "";

      const image = document.createElement("img");
      image.src = logo;
      image.alt = restaurantSettings.name + " logo";
      image.style.width = "100%";
      image.style.height = "100%";
      image.style.objectFit = "contain";

      brandMark.appendChild(image);
    } else {
      brandMark.textContent = "Q";
    }
  }

  let contact = $("#restaurantContact");

  if (!contact) {
    contact = document.createElement("p");
    contact.id = "restaurantContact";
    $(".footer").appendChild(contact);
  }

  const details = [];

  if (restaurantSettings.phone) {
    details.push("Phone: " + restaurantSettings.phone);
  }

  if (restaurantSettings.hours) {
    details.push("Hours: " + restaurantSettings.hours);
  }

  contact.textContent = details.join(" • ");

  $("#settingName").value = restaurantSettings.name;
  $("#settingPhone").value = restaurantSettings.phone;
  $("#settingLocation").value = restaurantSettings.location;
  $("#settingHours").value = restaurantSettings.hours;
  $("#settingAbout").value = restaurantSettings.about;
}

async function saveRestaurantSettings(event) {
  event.preventDefault();

  if (!ownerMode) return;

  const name = $("#settingName").value.trim();
  const phone = $("#settingPhone").value.trim();
  const location = $("#settingLocation").value.trim();
  const hours = $("#settingHours").value.trim();
  const about = $("#settingAbout").value.trim();
  const logoFile = $("#restaurantLogo").files[0];

  if (!name) {
    showToast("Please enter the restaurant name.");
    return;
  }

  let logo = restaurantSettings.logo;

  try {
    if (logoFile) {
      logo = await compressImage(logoFile);
    }
  } catch (error) {
    showToast(error.message);
    return;
  }

  const updated = {
    name,
    phone,
    location,
    hours,
    about,
    logo
  };

  try {
    localStorage.setItem(
      RESTAURANT_KEY,
      JSON.stringify(updated)
    );

    restaurantSettings = updated;
    applyRestaurantSettings();

    $("#restaurantLogo").value = "";

    showToast("Restaurant settings saved!");
  } catch (error) {
    showToast("Could not save. Try a smaller logo.");
    console.error(error);
  }
}

/* ==========================================
   RENDER MENU
========================================== */

function renderMenu() {
  const query = $("#searchInput").value.trim().toLowerCase();

  const filtered = menu.filter(dish => {
    const matchesCategory =
      activeCategory === "All" ||
      dish.category === activeCategory;

    const matchesSearch =
      String(dish.name).toLowerCase().includes(query) ||
      String(dish.description).toLowerCase().includes(query) ||
      String(dish.category).toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  $("#resultsCount").textContent =
    `${filtered.length} ${filtered.length === 1 ? "dish" : "dishes"}`;

  $("#menuGrid").innerHTML = filtered.map(dish => {
    const image = safeImage(dish.image);

    return `
      <article class="food-card">
        <div class="food-image">
          ${
            image
              ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(dish.name)}" loading="lazy" onerror="this.style.display='none'">`
              : `<div class="image-placeholder">✦</div>`
          }

          ${dish.soldOut
            ? '<span class="sold-label">SOLD OUT</span>'
            : ""}
        </div>

        <div class="food-content">
          <span class="food-category">${escapeHTML(dish.category)}</span>
          <h3>${escapeHTML(dish.name)}</h3>
          <p class="food-description">${escapeHTML(dish.description)}</p>

          <div class="food-bottom">
            <span class="food-price">${formatPrice(dish.price)}</span>

            <button class="view-btn"
              data-view="${escapeHTML(dish.id)}"
              ${dish.soldOut ? "disabled" : ""}>
              ${dish.soldOut ? "Unavailable" : "View dish"}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  $("#emptyState").classList.toggle("hidden", filtered.length > 0);
}

/* ==========================================
   DISH DETAILS
========================================== */

function showDish(id) {
  const dish = menu.find(item => item.id === id);
  if (!dish) return;

  const image = safeImage(dish.image);

  $("#dishDetails").innerHTML = `
    <span class="eyebrow">${escapeHTML(dish.category)}</span>
    <h2>${escapeHTML(dish.name)}</h2>

    ${
      image
        ? `<img class="modal-dish-image" src="${escapeHTML(image)}" alt="${escapeHTML(dish.name)}">`
        : ""
    }

    <p class="modal-dish-description">${escapeHTML(dish.description)}</p>
    <p class="modal-price">${formatPrice(dish.price)}</p>

    <p class="muted">
      ${dish.soldOut
        ? "Currently unavailable."
        : "Available to order at the restaurant."}
    </p>
  `;

  openModal("dishModal");
}

/* ==========================================
   CATEGORY FILTER
========================================== */

function setCategory(category) {
  activeCategory = category;

  document.querySelectorAll(".category").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.category === category
    );
  });

  renderMenu();
}

/* ==========================================
   OWNER DASHBOARD
========================================== */

function enterOwnerMode() {
  const enteredPin = prompt("Enter the demo owner PIN:");

  if (enteredPin === null) return;

  if (enteredPin !== OWNER_PIN) {
    showToast("Incorrect PIN.");
    return;
  }

  ownerMode = true;

  renderOwnerList();
  resetDishForm();
  applyRestaurantSettings();

  openModal("ownerModal");
  $("#ownerBtn").textContent = "Owner active";
}

function exitOwnerMode() {
  ownerMode = false;

  closeModal("ownerModal");
  $("#ownerBtn").textContent = "Owner mode";

  resetDishForm();
}

function renderOwnerList() {
  $("#ownerDishCount").textContent = `${menu.length} items`;

  $("#ownerDishList").innerHTML = menu.map(dish => `
    <div class="owner-dish-row">
      <div>
        <strong>${escapeHTML(dish.name)}</strong>
        <small>
          ${formatPrice(dish.price)} ·
          ${escapeHTML(dish.category)} ·
          ${dish.soldOut ? "Sold out" : "Available"}
        </small>
      </div>

      <button class="small-action" data-edit="${escapeHTML(dish.id)}">
        Edit
      </button>

      <button class="small-action" data-toggle="${escapeHTML(dish.id)}">
        ${dish.soldOut ? "Available" : "Sold out"}
      </button>

      <button class="small-action danger" data-delete="${escapeHTML(dish.id)}">
        Delete
      </button>
    </div>
  `).join("");
}

/* ==========================================
   ADD / EDIT DISHES
========================================== */

function resetDishForm() {
  $("#dishForm").reset();
  $("#dishId").value = "";
  $("#saveDishBtn").textContent = "Add dish";
  $("#cancelEditBtn").classList.add("hidden");
}

function editDish(id) {
  if (!ownerMode) return;

  const dish = menu.find(item => item.id === id);
  if (!dish) return;

  $("#dishId").value = dish.id;
  $("#dishName").value = dish.name;
  $("#dishDescription").value = dish.description;
  $("#dishPrice").value = dish.price;
  $("#dishCategory").value = dish.category;
  $("#dishImage").value = "";

  $("#saveDishBtn").textContent = "Save changes";
  $("#cancelEditBtn").classList.remove("hidden");
}

async function saveDish(event) {
  event.preventDefault();

  if (!ownerMode) return;

  const id = $("#dishId").value;
  const name = $("#dishName").value.trim();
  const description = $("#dishDescription").value.trim();
  const price = Number($("#dishPrice").value);
  const category = $("#dishCategory").value;
  const file = $("#dishImage").files[0];

  if (!name || !description || !Number.isFinite(price) || price <= 0) {
    showToast("Please enter valid dish details.");
    return;
  }

  const existingDish = id
    ? menu.find(dish => dish.id === id)
    : null;

  if (id && !existingDish) return;

  let image = existingDish ? existingDish.image || "" : "";

  try {
    if (file) {
      image = await compressImage(file);
    }
  } catch (error) {
    showToast(error.message);
    return;
  }

  const dishData = {
    id: id || "dish-" + Date.now(),
    name,
    description,
    price,
    category,
    image,
    soldOut: existingDish ? existingDish.soldOut : false
  };

  if (id) {
    const index = menu.findIndex(dish => dish.id === id);
    menu[index] = dishData;
  } else {
    menu.push(dishData);
  }

  if (!saveMenu()) return;

  renderMenu();
  renderOwnerList();
  resetDishForm();

  showToast(id ? "Dish updated." : "New dish added.");
}

/* ==========================================
   SOLD OUT / DELETE
========================================== */

function toggleSoldOut(id) {
  if (!ownerMode) return;

  const dish = menu.find(item => item.id === id);
  if (!dish) return;

  dish.soldOut = !dish.soldOut;

  if (!saveMenu()) return;

  renderMenu();
  renderOwnerList();

  showToast(
    dish.soldOut ? "Dish marked sold out." : "Dish is available."
  );
}

function deleteDish(id) {
  if (!ownerMode) return;

  const dish = menu.find(item => item.id === id);
  if (!dish) return;

  if (!confirm(`Delete "${dish.name}" from the menu?`)) return;

  const previousMenu = menu;
  menu = menu.filter(item => item.id !== id);

  if (!saveMenu()) {
    menu = previousMenu;
    return;
  }

  renderMenu();
  renderOwnerList();
  resetDishForm();

  showToast("Dish deleted.");
}

/* ==========================================
   QR CODE
========================================== */

function makeMenuLink() {
  const table = $("#tableSelect").value;
  const url = new URL(window.location.href);

  url.searchParams.set("table", table);

  return url.href;
}

function openQR() {
  openModal("qrModal");
  renderQR();
}

function renderQR() {
  const link = makeMenuLink();

  $("#qrLink").textContent = link;
  $("#qrCanvas").innerHTML = "";

  if (typeof QRCode === "undefined") {
    $("#qrCanvas").textContent =
      "QR library did not load. Check your internet connection.";
    return;
  }

  new QRCode($("#qrCanvas"), {
    text: link,
    width: 180,
    height: 180,
    correctLevel: QRCode.CorrectLevel.H
  });
}

async function copyMenuLink() {
  const link = makeMenuLink();

  try {
    await navigator.clipboard.writeText(link);
    showToast("Menu link copied.");
  } catch {
    const field = document.createElement("textarea");

    field.value = link;
    document.body.appendChild(field);
    field.select();

    try {
      document.execCommand("copy");
      showToast("Menu link copied.");
    } catch {
      showToast("Copy failed. Select and copy the link.");
    }

    field.remove();
  }
}

/* ==========================================
   EVENT LISTENERS
========================================== */

$("#restaurantForm").addEventListener(
  "submit",
  saveRestaurantSettings
);

$("#searchInput").addEventListener("input", renderMenu);

$("#categoryList").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");

  if (button) {
    setCategory(button.dataset.category);
  }
});

$("#menuGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-view]");

  if (button) {
    showDish(button.dataset.view);
  }
});

$("#ownerBtn").addEventListener("click", enterOwnerMode);
$("#exitOwnerBtn").addEventListener("click", exitOwnerMode);
$("#dishForm").addEventListener("submit", saveDish);
$("#cancelEditBtn").addEventListener("click", resetDishForm);

$("#ownerDishList").addEventListener("click", event => {
  const editButton = event.target.closest("[data-edit]");
  const toggleButton = event.target.closest("[data-toggle]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) editDish(editButton.dataset.edit);
  if (toggleButton) toggleSoldOut(toggleButton.dataset.toggle);
  if (deleteButton) deleteDish(deleteButton.dataset.delete);
});

$("#qrOpenBtn").addEventListener("click", openQR);
$("#tableSelect").addEventListener("change", renderQR);
$("#copyLinkBtn").addEventListener("click", copyMenuLink);

document.addEventListener("click", event => {
  const closeButton = event.target.closest("[data-close]");

  if (closeButton) {
    closeModal(closeButton.dataset.close);
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    document.querySelectorAll(".modal:not(.hidden)").forEach(modal => {
      closeModal(modal.id);
    });
  }
});

/* ==========================================
   INITIAL PAGE SETUP
========================================== */

$("#year").textContent = new Date().getFullYear();

applyRestaurantSettings();

const tableFromURL =
  new URLSearchParams(window.location.search).get("table");

if (tableFromURL && /^[1-8]$/.test(tableFromURL)) {
  $("#tableSelect").value = tableFromURL;
}

renderMenu();


/* ==========================================
   QUMRIX ORDERING SYSTEM
   Cart + Checkout + WhatsApp + Owner Orders
========================================== */

const QX_CART_KEY = "qumrix_cart_v1";
const QX_ORDERS_KEY = "qumrix_orders_v1";

let qxCart = [];
let qxOrders = [];

try {
  qxCart = JSON.parse(localStorage.getItem(QX_CART_KEY)) || [];
  qxOrders = JSON.parse(localStorage.getItem(QX_ORDERS_KEY)) || [];
  if (!Array.isArray(qxCart)) qxCart = [];
  if (!Array.isArray(qxOrders)) qxOrders = [];
} catch (error) {
  qxCart = [];
  qxOrders = [];
}

function qxSaveCart() {
  localStorage.setItem(QX_CART_KEY, JSON.stringify(qxCart));
}

function qxSaveOrders() {
  try {
    localStorage.setItem(QX_ORDERS_KEY, JSON.stringify(qxOrders));
    return true;
  } catch (error) {
    showToast("Could not save order. Storage may be full.");
    return false;
  }
}

/* ORDERING DESIGN */

const qxStyle = document.createElement("style");

qxStyle.textContent = `
.qx-cart-button {
  position: fixed;
  right: 18px;
  bottom: 20px;
  z-index: 1000;
  background: #183d30;
  color: #fff;
  border: 1px solid #c8a96b;
  border-radius: 50px;
  padding: 14px 20px;
  font-weight: 700;
  box-shadow: 0 5px 20px #0003;
  cursor: pointer;
}
.qx-cart-button span {
  background: #c8a96b;
  color: #183d30;
  border-radius: 50%;
  padding: 3px 8px;
  margin-left: 6px;
}
.qx-add-button {
  background: #183d30;
  color: white;
  border: 0;
  border-radius: 8px;
  padding: 10px 14px;
  font-weight: 700;
  cursor: pointer;
}
.qx-layer {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: #0009;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}
.qx-layer.hidden { display: none; }
.qx-panel {
  background: #fffdf7;
  color: #24352b;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  border-radius: 16px;
  padding: 20px;
}
.qx-panel h2 { margin-top: 0; }
.qx-close {
  float: right;
  border: 0;
  background: transparent;
  font-size: 25px;
  cursor: pointer;
}
.qx-cart-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid #ddd;
}
.qx-quantity button, .qx-remove {
  padding: 6px 10px;
  border: 1px solid #ccc;
  background: white;
  border-radius: 6px;
  cursor: pointer;
}
.qx-total {
  display: flex;
  justify-content: space-between;
  font-size: 19px;
  font-weight: bold;
  margin: 18px 0;
}
.qx-primary {
  display: block;
  width: 100%;
  padding: 13px;
  margin-top: 12px;
  border: 0;
  border-radius: 8px;
  background: #183d30;
  color: white;
  font-weight: bold;
  cursor: pointer;
}
.qx-field {
  display: block;
  margin: 12px 0;
  font-weight: 600;
}
.qx-field input, .qx-field textarea, .qx-field select {
  width: 100%;
  box-sizing: border-box;
  display: block;
  margin-top: 6px;
  padding: 12px;
  border: 1px solid #ccc;
  border-radius: 8px;
  font: inherit;
}
.qx-order-card {
  border: 1px solid #ddd;
  border-radius: 10px;
  padding: 12px;
  margin: 12px 0;
  background: white;
}
.qx-order-card button {
  padding: 7px 10px;
  margin: 5px 5px 0 0;
  border: 0;
  border-radius: 6px;
  background: #183d30;
  color: white;
}
.qx-muted { color: #777; font-size: 13px; }
`;

document.head.appendChild(qxStyle);

/* CREATE CART BUTTON */

const qxCartButton = document.createElement("button");
qxCartButton.className = "qx-cart-button";
qxCartButton.innerHTML = '🛒 Cart <span id="qxCartCount">0</span>';
document.body.appendChild(qxCartButton);

/* CREATE CART AND CHECKOUT WINDOWS */

const qxLayer = document.createElement("div");
qxLayer.id = "qxCartLayer";
qxLayer.className = "qx-layer hidden";

qxLayer.innerHTML = `
  <div class="qx-panel">
    <button class="qx-close" id="qxCloseCart">×</button>
    <h2>Your Shopping Cart</h2>
    <div id="qxCartItems"></div>
    <div class="qx-total">
      <span>Total</span>
      <span id="qxCartTotal">0 ETB</span>
    </div>
    <button class="qx-primary" id="qxCheckoutButton">
      Continue to Checkout
    </button>
  </div>
`;

document.body.appendChild(qxLayer);

const qxCheckoutLayer = document.createElement("div");
qxCheckoutLayer.id = "qxCheckoutLayer";
qxCheckoutLayer.className = "qx-layer hidden";

qxCheckoutLayer.innerHTML = `
  <div class="qx-panel">
    <button class="qx-close" id="qxCloseCheckout">×</button>
    <h2>Customer Checkout</h2>

    <form id="qxCheckoutForm">
      <label class="qx-field">
        Full name
        <input id="qxCustomerName" required maxlength="80"
          placeholder="Your name">
      </label>

      <label class="qx-field">
        Phone number
        <input id="qxCustomerPhone" required
          type="tel" maxlength="20"
          placeholder="+2519XXXXXXXX">
      </label>

      <label class="qx-field">
        Order type
        <select id="qxOrderType">
          <option value="Dine-in">Dine-in</option>
          <option value="Takeaway">Takeaway</option>
          <option value="Delivery">Delivery</option>
        </select>
      </label>

      <label class="qx-field">
        Table number (if dining in)
        <select id="qxOrderTable">
          <option value="">Not selected</option>
          <option value="1">Table 1</option>
          <option value="2">Table 2</option>
          <option value="3">Table 3</option>
          <option value="4">Table 4</option>
          <option value="5">Table 5</option>
          <option value="6">Table 6</option>
          <option value="7">Table 7</option>
          <option value="8">Table 8</option>
        </select>
      </label>

      <label class="qx-field">
        Delivery address (if needed)
        <textarea id="qxOrderAddress" rows="2"
          placeholder="Enter delivery address"></textarea>
      </label>

      <label class="qx-field">
        Additional note (optional)
        <textarea id="qxOrderNote" rows="2"
          placeholder="Any special instructions?"></textarea>
      </label>

      <div class="qx-total">
        <span>Order total</span>
        <span id="qxCheckoutTotal">0 ETB</span>
      </div>

      <button class="qx-primary" type="submit">
        Place Order on WhatsApp
      </button>
    </form>
  </div>
`;

document.body.appendChild(qxCheckoutLayer);

/* CART FUNCTIONS */

function qxCartTotal() {
  return qxCart.reduce((total, item) => {
    return total + item.price * item.quantity;
  }, 0);
}

function qxUpdateCount() {
  const count = qxCart.reduce(
    (total, item) => total + item.quantity, 0
  );

  document.querySelector("#qxCartCount").textContent = count;
}

function qxAddToCart(id) {
  const dish = menu.find(item => item.id === id);

  if (!dish || dish.soldOut) {
    showToast("This dish is unavailable.");
    return;
  }

  const existing = qxCart.find(item => item.id === id);

  if (existing) {
    existing.quantity += 1;
  } else {
    qxCart.push({
      id: dish.id,
      name: dish.name,
      price: Number(dish.price),
      quantity: 1
    });
  }

  qxSaveCart();
  qxUpdateCount();
  showToast(dish.name + " added to cart.");
}

function qxChangeQuantity(id, amount) {
  const item = qxCart.find(item => item.id === id);
  if (!item) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    qxCart = qxCart.filter(item => item.id !== id);
  }

  qxSaveCart();
  qxRenderCart();
}

function qxRemoveItem(id) {
  qxCart = qxCart.filter(item => item.id !== id);
  qxSaveCart();
  qxRenderCart();
}

function qxRenderCart() {
  const container = document.querySelector("#qxCartItems");

  if (!qxCart.length) {
    container.innerHTML = "<p>Your cart is empty.</p>";
  } else {
    container.innerHTML = qxCart.map(item => `
      <div class="qx-cart-row">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <div class="qx-muted">
            ${formatPrice(item.price)} each
          </div>
          <div>
            ${formatPrice(item.price * item.quantity)}
          </div>
        </div>

        <div class="qx-quantity">
          <button data-qx-minus="${escapeHTML(item.id)}">−</button>
          <strong>${item.quantity}</strong>
          <button data-qx-plus="${escapeHTML(item.id)}">+</button>
          <button class="qx-remove"
            data-qx-remove="${escapeHTML(item.id)}">×</button>
        </div>
      </div>
    `).join("");
  }

  document.querySelector("#qxCartTotal").textContent =
    formatPrice(qxCartTotal());

  qxUpdateCount();
}

/* OPEN CART AND CHECKOUT */

function qxOpenCart() {
  qxRenderCart();
  qxLayer.classList.remove("hidden");
}

function qxCloseCart() {
  qxLayer.classList.add("hidden");
}

function qxOpenCheckout() {
  if (!qxCart.length) {
    showToast("Your cart is empty.");
    return;
  }

  qxLayer.classList.add("hidden");

  document.querySelector("#qxCheckoutTotal").textContent =
    formatPrice(qxCartTotal());

  const table = $("#tableSelect")?.value || "";

  if (table) {
    $("#qxOrderTable").value = table;
  }

  qxCheckoutLayer.classList.remove("hidden");
}


/* TELEGRAM CHECKOUT */

async function qxSendOrder(event) {
  event.preventDefault();

  if (!qxCart.length) {
    showToast("Your cart is empty.");
    return;
  }

  const form = $("#qxCheckoutForm");
  const submitButton = form.querySelector(
    'button[type="submit"]'
  );

  if (submitButton.disabled) return;

  const name = $("#qxCustomerName").value.trim();
  const customerPhone = $("#qxCustomerPhone").value.trim();
  const type = $("#qxOrderType").value;
  const table = $("#qxOrderTable").value;
  const address = $("#qxOrderAddress").value.trim();
  const note = $("#qxOrderNote").value.trim();

  if (!name || !customerPhone) {
    showToast("Enter your name and phone number.");
    return;
  }

  if (type === "Delivery" && !address) {
    showToast("Please enter your delivery address.");
    return;
  }

  if (!QX_ORDER_API) {
    showToast("Backend URL is missing.");
    return;
  }

  const order = {
    id: "QX-" + Date.now(),
    date: new Date().toLocaleString(),
    customer: name,
    phone: customerPhone,
    type,
    table,
    address,
    note,
    items: qxCart.map(item => ({...item})),
    total: qxCartTotal(),
    status: "New"
  };

  const lines = order.items.map(item =>
    `${item.name} x ${item.quantity} = ${
      formatPrice(item.price * item.quantity)
    }`
  );

  const message = [
    `NEW ORDER — ${restaurantSettings.name}`,
    "",
    `Order: ${order.id}`,
    `Customer: ${name}`,
    `Phone: ${customerPhone}`,
    `Type: ${type}`,
    table ? `Table: ${table}` : "",
    address ? `Address: ${address}` : "",
    "",
    "ORDER ITEMS:",
    ...lines,
    "",
    `TOTAL: ${formatPrice(order.total)}`,
    note ? `Note: ${note}` : ""
  ].filter(Boolean).join("\n");

  submitButton.disabled = true;
  submitButton.textContent = "Sending order...";

  try {
    await fetch(QX_ORDER_API, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({ message })
    });

    qxOrders.unshift(order);

    if (!qxSaveOrders()) {
      qxOrders.shift();
    }

    qxCart = [];
    qxSaveCart();
    qxUpdateCount();

    qxCheckoutLayer.classList.add("hidden");
    form.reset();

    qxRenderOwnerOrders();

    showToast(
      "Order request sent. Please wait for restaurant confirmation."
    );

  } catch (error) {
    console.error("Order submission error:", error);
    showToast("Network error. Please try again.");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Place Order on Telegram";
  }
}







/* OWNER ORDER DASHBOARD */

function qxRenderOwnerOrders() {
  const container = $("#qxOwnerOrders");
  if (!container) return;

  if (!qxOrders.length) {
    container.innerHTML = "<p>No orders received yet.</p>";
    return;
  }

  container.innerHTML = qxOrders.map(order => `
    <div class="qx-order-card">
      <strong>${escapeHTML(order.id)}</strong>
      <p>
        ${escapeHTML(order.customer)} ·
        ${escapeHTML(order.phone)}
      </p>
      <p class="qx-muted">
        ${escapeHTML(order.date)} ·
        ${escapeHTML(order.type)}
        ${order.table ? " · Table " + escapeHTML(order.table) : ""}
      </p>

      ${order.items.map(item => `
        <div>
          ${escapeHTML(item.name)} × ${item.quantity}
          — ${formatPrice(item.price * item.quantity)}
        </div>
      `).join("")}

      <p><strong>Total: ${formatPrice(order.total)}</strong></p>
      <p>Status: <strong>${escapeHTML(order.status)}</strong></p>

      ${order.address
        ? `<p>Address: ${escapeHTML(order.address)}</p>`
        : ""}

      ${order.note
        ? `<p>Note: ${escapeHTML(order.note)}</p>`
        : ""}

      <button data-qx-status="${escapeHTML(order.id)}"
        data-qx-next="Preparing">Preparing</button>

      <button data-qx-status="${escapeHTML(order.id)}"
        data-qx-next="Completed">Completed</button>

      <button data-qx-delete-order="${escapeHTML(order.id)}">
        Delete
      </button>
    </div>
  `).join("");
}

function qxChangeOrderStatus(id, status) {
  if (!ownerMode) return;

  const order = qxOrders.find(item => item.id === id);
  if (!order) return;

  order.status = status;
  qxSaveOrders();
  qxRenderOwnerOrders();

  showToast("Order updated.");
}

function qxDeleteOrder(id) {
  if (!ownerMode) return;

  if (!confirm("Delete this order?")) return;

  qxOrders = qxOrders.filter(item => item.id !== id);
  qxSaveOrders();
  qxRenderOwnerOrders();

  showToast("Order deleted.");
}

/* ADD OWNER ORDER PANEL */

const qxOwnerModal = $("#ownerModal");

if (qxOwnerModal) {
  const qxOrdersPanel = document.createElement("section");

  qxOrdersPanel.id = "qxOrdersPanel";
  qxOrdersPanel.innerHTML = `
    <hr>
    <h2>Customer Orders</h2>
    <p class="qx-muted">
      Orders saved in this browser.
    </p>
    <div id="qxOwnerOrders"></div>
  `;

  qxOwnerModal.appendChild(qxOrdersPanel);
}

/* ADD TO MENU CARDS */

const qxOriginalRenderMenu = renderMenu;

renderMenu = function() {
  qxOriginalRenderMenu();

  document.querySelectorAll("#menuGrid .food-card").forEach(card => {
    if (card.querySelector("[data-qx-add]")) return;

    const viewButton = card.querySelector("[data-view]");
    if (!viewButton || viewButton.disabled) return;

    const addButton = document.createElement("button");
    addButton.className = "qx-add-button";
    addButton.textContent = "Add to cart";
    addButton.dataset.qxAdd = viewButton.dataset.view;

    card.querySelector(".food-bottom").appendChild(addButton);
  });
};

/* EVENT LISTENERS */

qxCartButton.addEventListener("click", qxOpenCart);

$("#qxCloseCart").addEventListener("click", qxCloseCart);

$("#qxCloseCheckout").addEventListener("click", () => {
  qxCheckoutLayer.classList.add("hidden");
});

$("#qxCheckoutButton").addEventListener("click", qxOpenCheckout);

$("#qxCheckoutForm").addEventListener("submit", qxSendOrder);

$("#menuGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-qx-add]");
  if (button) {
    qxAddToCart(button.dataset.qxAdd);
  }
});

$("#qxCartItems").addEventListener("click", event => {
  const minus = event.target.closest("[data-qx-minus]");
  const plus = event.target.closest("[data-qx-plus]");
  const remove = event.target.closest("[data-qx-remove]");

  if (minus) qxChangeQuantity(minus.dataset.qxMinus, -1);
  if (plus) qxChangeQuantity(plus.dataset.qxPlus, 1);
  if (remove) qxRemoveItem(remove.dataset.qxRemove);
});

if (qxOwnerModal) {
  qxOwnerModal.addEventListener("click", event => {
    const statusButton = event.target.closest("[data-qx-status]");
    const deleteButton = event.target.closest("[data-qx-delete-order]");

    if (statusButton) {
      qxChangeOrderStatus(
        statusButton.dataset.qxStatus,
        statusButton.dataset.qxNext
      );
    }

    if (deleteButton) {
      qxDeleteOrder(deleteButton.dataset.qxDeleteOrder);
    }
  });
}

/* FINAL SETUP */

qxUpdateCount();
renderMenu();
