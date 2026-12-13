
import React, { useMemo, useState } from "react";
import CoffeeChatbot from "./CoffeeChatbot.jsx";
import { sendOrderToServer } from "./network.js";
import { motion } from "framer-motion";
import {
  Coffee,
  ShoppingBag,
  Plus,
  Minus,
  Menu,
  X,
} from "lucide-react";

const initialMenu = [
  {
    id: 1,
    name: "Cappuccino",
    description: "Espresso, steamed milk & silky foam",
    price: 4.5,
    category: "Coffee",
    image:
      "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 2,
    name: "Caramel Latte",
    description: "Smooth espresso with caramel sweetness",
    price: 5.25,
    category: "Coffee",
    image:
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 3,
    name: "Classic Espresso",
    description: "Bold, rich and beautifully balanced",
    price: 3.0,
    category: "Coffee",
    image:
      "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 4,
    name: "Mocha",
    description: "Chocolate, espresso & creamy milk",
    price: 5.0,
    category: "Coffee",
    image:
      "https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 5,
    name: "Fresh Sandwich",
    description: "Freshly prepared with delicious fillings",
    price: 7.25,
    category: "Food",
    image:
      "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 6,
    name: "Chocolate Croissant",
    description: "Flaky pastry with a chocolate center",
    price: 4.0,
    category: "Food",
    image:
      "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80",
  },
];

export default function App() {
  const [customerName, setCustomerName] = useState("");
  const [menuItems, setMenuItems] = useState(initialMenu);
  const [cart, setCart] = useState({});
  const [category, setCategory] = useState("All");
  const [order, setOrder] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const money = (value) => `$${value.toFixed(2)}`;

  const filteredMenu =
    category === "All"
      ? menuItems
      : menuItems.filter((item) => item.category === category);

  const totalItems = Object.values(cart).reduce(
    (sum, quantity) => sum + quantity,
    0
  );

  const total = useMemo(() => {
    return menuItems.reduce(
      (sum, item) => sum + item.price * (cart[item.id] || 0),
      0
    );
  }, [menuItems, cart]);

  function updateQuantity(id, change) {
    setCart((previous) => {
      const nextQuantity = (previous[id] || 0) + change;

      if (nextQuantity <= 0) {
        const updated = { ...previous };
        delete updated[id];
        return updated;
      }

      return { ...previous, [id]: nextQuantity };
    });
  }

  function processOrder(event) {
    event.preventDefault();

    if (!customerName.trim()) {
      alert("Please enter your name.");
      return;
    }

    if (totalItems === 0) {
      alert("Please add something to your order.");
      return;
    }

    const items = menuItems
      .filter((item) => cart[item.id])
      .map((item) => ({
        ...item,
        quantity: cart[item.id],
      }));

    const newOrder = {
      customerName: customerName.trim(),
      items: items.map(({ id, name, price, quantity }) => ({ id, name, price, quantity })),
      total,
    };

    setOrder(newOrder);
    setPaymentMessage("Sending order to the coffee shop server...");

    sendOrderToServer(newOrder)
      .then((response) => {
        setPaymentMessage(response.message || `Order ${response.orderId} received by the server.`);
      })
      .catch((error) => {
        setPaymentMessage(`Network unavailable: ${error.message}. Start the TCP server and bridge, then try again.`);
      });
  }

  function processPayment() {
    if (!order) return;

    setPaymentMessage(
      `Payment of ${money(order.total)} processed successfully!`
    );
  }

  function updateMenu(id, newPrice) {
    setMenuItems((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, price: Number(newPrice) }
          : item
      )
    );
  }

  function resetOrder() {
    setCart({});
    setCustomerName("");
    setOrder(null);
    setPaymentMessage("");
  }

  return (
    <div className="coffee-app">
      <header className="navbar">
        <a href="#home" className="brand">
          <img src="/coffee-logo.png" alt="Daily Grind coffee logo" />
          <span>
            Daily<span className="brand-highlight">Grind.</span>
          </span>
        </a>

        <button
          className="mobile-toggle"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Toggle menu"
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>

        <nav className={mobileMenu ? "nav-links open" : "nav-links"}>
          <a href="#home" onClick={() => setMobileMenu(false)}>Home</a>
          <a href="#menu" onClick={() => setMobileMenu(false)}>Menu</a>
          <a href="#order" onClick={() => setMobileMenu(false)}>Order</a>
        </nav>

        <a href="#order" className="cart-button">
          <ShoppingBag size={18} />
          <span>Cart</span>
          <span className="cart-count">{totalItems}</span>
        </a>
      </header>

      <section className="hero" id="home">
        <motion.div
          className="hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <span className="hero-tag">YOUR DAILY COFFEE MOMENT</span>

          <h1>
            Coffee that makes
            <br />
            your day <em>better.</em>
          </h1>

          <p>
            Freshly brewed coffee, delicious bites, and
            a cozy little moment just for you.
          </p>

          <a href="#menu" className="hero-button">
            Explore our menu <span>→</span>
          </a>

          <div className="hero-rating">
            <Coffee size={18} />
            <span>Made fresh. Served with love.</span>
          </div>
        </motion.div>

        <motion.div
          className="hero-image"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
        >
          <img src="/coffee-logo.png" alt="Latte art coffee" />
          <div className="hero-image-label">
            <span>GOOD COFFEE</span>
            <strong>GOOD MOOD.</strong>
          </div>
        </motion.div>
      </section>

      <section className="menu-section" id="menu">
        <div className="section-title">
          <div>
            <span className="section-tag">OUR MENU</span>
            <h2>Find your <em>favourite.</em></h2>
          </div>
          <p>Made with quality ingredients<br />and a whole lot of love.</p>
        </div>

        <div className="category-tabs">
          {["All", "Coffee", "Food"].map((item) => (
            <button
              key={item}
              className={category === item ? "active" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="menu-grid">
          {filteredMenu.map((item, index) => (
            <motion.article
              className="menu-card"
              key={item.id}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              whileHover={{ y: -6 }}
            >
              <div className="menu-image">
                <img src={item.image} alt={item.name} />
                <span className="menu-category">{item.category}</span>
              </div>

              <div className="menu-card-content">
                <div className="menu-card-heading">
                  <h3>{item.name}</h3>
                  <strong>{money(item.price)}</strong>
                </div>

                <p>{item.description}</p>

                <div className="menu-card-bottom">
                  {cart[item.id] ? (
                    <div className="quantity-control">
                      <button onClick={() => updateQuantity(item.id, -1)}>
                        <Minus size={14} />
                      </button>
                      <span>{cart[item.id]}</span>
                      <button onClick={() => updateQuantity(item.id, 1)}>
                        <Plus size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      className="add-button"
                      onClick={() => updateQuantity(item.id, 1)}
                    >
                      <Plus size={15} /> Add to order
                    </button>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="order-section" id="order">
        <div className="order-panel">
          <div className="order-heading">
            <span className="section-tag">YOUR ORDER</span>
            <h2>Almost <em>there.</em></h2>
          </div>

          <form onSubmit={processOrder}>
            <label htmlFor="customerName">Your name</label>
            <input
              id="customerName"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Enter your name"
            />

            <div className="order-items">
              {menuItems
                .filter((item) => cart[item.id])
                .map((item) => (
                  <div className="order-item" key={item.id}>
                    <span>
                      {item.name} × {cart[item.id]}
                    </span>
                    <strong>
                      {money(item.price * cart[item.id])}
                    </strong>
                  </div>
                ))}

              {totalItems === 0 && (
                <p className="empty-cart">
                  Your cart is empty. Add something delicious!
                </p>
              )}
            </div>

            <div className="order-total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>

            <button className="checkout-button" type="submit">
              Process order <span>→</span>
            </button>
          </form>

          {order && (
            <div className="order-confirmation">
              <h3>Thank you, {order.customerName}!</h3>
              <p>Your order has been processed.</p>

              <button className="checkout-button" onClick={processPayment}>
                Process payment
              </button>

              {paymentMessage && (
                <p className="payment-success">{paymentMessage}</p>
              )}

              <button className="new-order-button" onClick={resetOrder}>
                Start a new order
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="admin-menu">
        <h2>Menu price management</h2>
        <p>Update prices for your coffee shop menu.</p>

        <div className="admin-price-list">
          {menuItems.map((item) => (
            <label key={item.id}>
              {item.name}
              <input
                type="number"
                min="0"
                step="0.01"
                value={item.price}
                onChange={(event) =>
                  updateMenu(item.id, event.target.value)
                }
              />
            </label>
          ))}
        </div>
      </section>

      <CoffeeChatbot menuItems={menuItems} />

      <footer className="footer">
        <a href="#home" className="brand">
          <img src="/coffee-logo.png" alt="" />
          <span>
            Daily<span className="brand-highlight">Grind.</span>
          </span>
        </a>

        <p>GOOD COFFEE. GOOD COMPANY.</p>
        <span>© 2026 DAILY GRIND</span>
      </footer>
    </div>
  );
}
