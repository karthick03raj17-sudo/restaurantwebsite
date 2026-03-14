// Simple cart/demo helper for the restaurant demo.
// Stores cart items in localStorage and uses them to prefill the order page.

const CART_KEY = "restaurant.cart";

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function addToCart(item) {
  if (!item?.name) return;

  const quantity = parseInt(item.quantity, 10) || 1;
  const price = item.price ?? "";

  const cart = getCart();
  const existing = cart.find((entry) => entry.name === item.name);

  if (existing) {
    existing.quantity += quantity;

    const existingPriceNum = parseFloat(existing.price);
    const newPriceNum = parseFloat(price);
    // If we previously stored a Market Price placeholder, allow updating it when a numeric price is provided.
    if (!isNaN(newPriceNum) && isNaN(existingPriceNum)) {
      existing.price = newPriceNum;
    }
  } else {
    cart.push({ name: item.name, price, quantity });
  }

  saveCart(cart);
  updateCartCount();
}

function removeFromCart(name) {
  const cart = getCart();
  const updated = cart.filter((entry) => entry.name !== name);
  saveCart(updated);
  updateCartCount();
  renderCartSummary();
}

function clearCart() {
  saveCart([]);
  updateCartCount();
  renderCartSummary();
}

function updateCartCount() {
  const cartCount = document.querySelector("#cart-count");
  if (!cartCount) return;

  const totalItems = getCart().reduce((sum, item) => sum + (item.quantity || 0), 0);
  cartCount.textContent = totalItems;
  cartCount.style.display = totalItems > 0 ? "inline-flex" : "none";
}

function formatPrice(value) {
  if (!value) return "";
  return typeof value === "number" ? `₹${value}` : value;
}

function renderCartSummary() {
  const container = document.querySelector(".cart-summary");
  if (!container) return;

  const cart = getCart();
  container.innerHTML = "";

  if (!cart.length) {
    container.innerHTML =
      `
      <div class="cart-empty">
        <p>Your cart is empty. Add items from the <a href="menu.html">menu</a>.</p>
      </div>
    `;
    return;
  }

  const rows = cart
    .map((item) => {
      const priceText = formatPrice(item.price);
      const totalPrice = item.price && !isNaN(parseFloat(item.price)) ? `₹${(parseFloat(item.price) * item.quantity).toFixed(0)}` : "";
      return `
        <tr>
          <td>${item.name}</td>
          <td>${priceText}</td>
          <td>
            <button class="cart-qty-btn" data-action="decrease" data-name="${item.name}">-</button>
            <span class="qty">${item.quantity}</span>
            <button class="cart-qty-btn" data-action="increase" data-name="${item.name}">+</button>
          </td>
          <td>${totalPrice}</td>
          <td>
            <button class="cart-remove" data-name="${item.name}">Remove</button>
          </td>
        </tr>
      `;
    })
    .join("");

  const totalAmount = cart.reduce((sum, item) => {
    const priceNum = parseFloat(item.price);
    if (!isNaN(priceNum)) {
      return sum + priceNum * item.quantity;
    }
    return sum;
  }, 0);

  container.innerHTML = `
    <div class="cart-header">
      <h3>Your Cart</h3>
      <button class="btn btn-secondary" id="clear-cart">Clear cart</button>
    </div>
    <div class="cart-table-wrap">
      <table class="cart-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Price</th>
            <th>Qty</th>
            <th>Total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
    <div class="cart-total">
      <span>Total</span>
      <span class="cart-total-amount">₹${totalAmount.toFixed(0)}</span>
    </div>
  `;

  container.querySelectorAll(".cart-qty-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.name;
      const action = btn.dataset.action;
      const cart = getCart();
      const item = cart.find((entry) => entry.name === name);
      if (!item) return;

      if (action === "increase") {
        item.quantity += 1;
      } else if (action === "decrease") {
        item.quantity = Math.max(1, item.quantity - 1);
      }

      saveCart(cart);
      updateCartCount();
      renderCartSummary();
    });
  });

  container.querySelectorAll(".cart-remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeFromCart(btn.dataset.name);
    });
  });

  const clearBtn = container.querySelector("#clear-cart");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      clearCart();
      showToast("Cart cleared.");
    });
  }
}

function initMenuButtons() {
  const buttons = document.querySelectorAll(".order-button");
  buttons.forEach((btn) => {
    btn.addEventListener("click", (event) => {
      const food = btn.dataset.food;
      const price = btn.dataset.price;
      if (!food) return;

      // Prevent navigation so user can keep adding multiple items quickly.
      event.preventDefault();

      const isMarket = typeof price === "string" && price.toLowerCase().includes("market");

      // For market-price items, we don't add a placeholder to the cart to avoid incorrect totals.
      if (!isMarket) {
        addToCart({ name: food, price });
        showToast(`${food} added to cart.`);
      } else {
        showToast(`${food} selected. Enter the market price on the order page to add to cart.`);
      }

      // After a short delay, go to order page (optional). Comment out if not desired.
      window.setTimeout(() => {
        const params = new URLSearchParams({
          item: food,
          price: price,
        });
        window.location.href = `order.html?${params.toString()}`;
      }, 450);
    });
  });
}

function initOrderPage() {
  const notification = document.querySelector(".order-note");
  if (notification) {
    const cart = getCart();
    if (cart.length) {
      notification.textContent = `Your cart has ${cart.length} item${cart.length === 1 ? "" : "s"}. Review below and place your order.`;
      notification.style.display = "block";
    }
  }

  renderCartSummary();
}

function initToast() {
  const toast = document.querySelector(".toast");
  if (!toast) return;

  document.addEventListener("show-toast", (event) => {
    toast.textContent = event.detail.message || "";
    toast.classList.add("visible");
    window.setTimeout(() => {
      toast.classList.remove("visible");
    }, 2600);
  });
}

function showToast(message) {
  document.dispatchEvent(new CustomEvent("show-toast", { detail: { message } }));
}

function initOrderForm() {
  const form = document.querySelector(".order-form");
  if (!form) return;

  const foodSelect = form.querySelector("#food");
  const marketPriceWrapper = form.querySelector(".market-price-field");
  const marketPriceInput = form.querySelector("#market-price");

  function updateMarketPriceField() {
    if (!foodSelect || !marketPriceWrapper || !marketPriceInput) return;

    const selectedOption = foodSelect.selectedOptions[0];
    const price = selectedOption?.dataset?.price;
    const isMarket = typeof price === "string" && price.toLowerCase().includes("market");

    if (isMarket) {
      marketPriceWrapper.style.display = "";
      marketPriceInput.required = true;
    } else {
      marketPriceWrapper.style.display = "none";
      marketPriceInput.required = false;
      marketPriceInput.value = "";
    }
  }

  foodSelect?.addEventListener("change", updateMarketPriceField);

  // If the page was opened from the menu page, allow the menu selection to be prefilled.
  const params = new URLSearchParams(window.location.search);
  const preselectedFood = params.get("item");
  const preselectedPrice = params.get("price");
  if (preselectedFood) {
    foodSelect.value = preselectedFood;
    updateMarketPriceField();

    if (preselectedPrice && !isNaN(parseFloat(preselectedPrice))) {
      marketPriceInput.value = preselectedPrice;
    }
  }

  // Ensure fields show/hide correctly on initial load.
  updateMarketPriceField();

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const cart = getCart();
    const selectedFood = foodSelect?.value || "";
    const selectedOption = foodSelect?.selectedOptions[0];
    const selectedPrice = selectedOption?.dataset?.price;
    const quantityInput = form.querySelector("#quantity");
    const quantity = parseInt(quantityInput?.value || "1", 10) || 1;

    // If user selected a food item, add it to the cart (supports market price items).
    if (selectedFood) {
      let priceToUse = selectedPrice;

      if (typeof selectedPrice === "string" && selectedPrice.toLowerCase().includes("market")) {
        const marketValue = parseFloat(marketPriceInput?.value);
        if (!marketValue || marketValue <= 0) {
          showToast("Please enter a valid market price.");
          return;
        }
        priceToUse = marketValue;
      }

      addToCart({ name: selectedFood, price: priceToUse, quantity });
    }

    const cartAfterAdd = getCart();
    if (!cartAfterAdd.length) {
      showToast("Add at least one item to the cart before placing an order.");
      return;
    }

    // Build a WhatsApp order message
    const customerName = form.querySelector("#name")?.value.trim();
    const phone = form.querySelector("#phone")?.value.trim();
    const address = form.querySelector("#address")?.value.trim();

    const cartLines = cartAfterAdd.map((item) => {
      const price = parseFloat(item.price);
      const priceText = !isNaN(price) ? `₹${price.toFixed(0)}` : `${item.price}`;
      return `- ${item.name} x${item.quantity} (${priceText} each)`;
    });

    const totalAmount = cartAfterAdd.reduce((sum, item) => {
      const priceNum = parseFloat(item.price);
      if (!isNaN(priceNum)) {
        return sum + priceNum * item.quantity;
      }
      return sum;
    }, 0);

    // Send order via EmailJS (replace service/template IDs with your actual ones)
    const emailParams = {
      email: "abc@gmail.com",
      customer_name: customerName || "-",
      customer_phone: phone || "-",
      customer_address: address || "-",
      order_items: cartLines.join("\n"),
      order_total: `₹${totalAmount.toFixed(0)}`,
    };

    emailjs.send("Service_ID", "Template_ID", emailParams)
      .then(() => {
        showToast("Order sent successfully! We'll contact you shortly.");
        form.reset();
        clearCart();
      })
      .catch((error) => {
        console.error("Email send failed:", error);
        showToast("Order placed, but notification failed. Please contact us directly.");
        form.reset();
        clearCart();
      });
  });
}

function init() {
  initToast();
  updateCartCount();
  initMenuButtons();
  initOrderPage();
  initOrderForm();

  // Initialize EmailJS (replace with your actual public key)
  if (typeof emailjs === "undefined") {
    console.error("EmailJS library not loaded (emailjs is undefined). Check that the EmailJS script is included in order.html.");
    showToast("Email notifications are not available right now.");
    return;
  }

  emailjs.init("public_key");
}

document.addEventListener("DOMContentLoaded", init);
