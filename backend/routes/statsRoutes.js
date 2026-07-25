const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const Order = require("../models/Order");
const Conversation = require("../models/Conversation");

router.get("/dashboard", async (req, res) => {
  try {
    const [totalProducts, totalCustomers, totalConversations, orders] = await Promise.all([
      Product.countDocuments(),
      Customer.countDocuments(),
      Conversation.countDocuments(),
      Order.find().populate("products.productId"),
    ]);

    // Sales conversion = total revenue from all orders (price * quantity for each item)
    let totalSales = 0;
    for (const order of orders) {
      for (const item of order.products) {
        if (item.productId && item.productId.price) {
          totalSales += item.productId.price * (item.quantity || 1);
        }
      }
    }

    // Recent activity feed: latest orders + latest conversations, merged and sorted
    const recentOrders = orders
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 5)
      .map((o) => ({
        type: "order",
        text: `New order (${o.status}) — ${o.products.length} item(s)`,
        time: o.createdAt,
      }));

    const recentConversations = await Conversation.find().sort({ createdAt: -1 }).limit(5);
    const recentConvoFeed = recentConversations.map((c) => ({
      type: "conversation",
      text: `AI handled a "${c.intent}" query`,
      time: c.createdAt,
    }));

    const recentActivity = [...recentOrders, ...recentConvoFeed]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 6);

    res.status(200).json({
      totalProducts,
      totalCustomers,
      totalConversations,
      totalSales,
      recentActivity,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch dashboard stats", error: error.message });
  }
});

module.exports = router;
