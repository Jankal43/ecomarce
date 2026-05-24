const express = require('express');
const cors = require('cors');
const { ObjectId } = require('mongodb');
const dbo = require('./db');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Initialize DB and start server
dbo.connectToServer().then(() => {
  app.listen(port, () => {
    console.log(`Server is running on port: ${port}`);
  });
});

// GET /api/users - list users for the UI dropdown
app.get('/api/users', async (req, res) => {
  try {
    const db = dbo.getDb();
    const users = await db.collection('users').find({}).toArray();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products - list products
app.get('/api/products', async (req, res) => {
  try {
    const db = dbo.getDb();
    const products = await db.collection('products').find({}).toArray();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/users/:userId/addresses - add new address to a user (Demonstrates $push in Document DB!)
app.post('/api/users/:userId/addresses', async (req, res) => {
  try {
    const db = dbo.getDb();
    const userId = req.params.userId;
    const { street, city } = req.body;
    
    const newAddress = { street, city, isDefault: false };

    // This is the core NoSQL advantage - updating an embedded array without a separate table
    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(userId) },
      { $push: { addresses: newAddress } }
    );

    res.status(201).json(newAddress);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/:userId/orders - list orders for a user
app.get('/api/users/:userId/orders', async (req, res) => {
  try {
    const db = dbo.getDb();
    const userId = req.params.userId;
    const orders = await db.collection('orders').find({ userId: new ObjectId(userId) }).sort({ createdAt: -1 }).toArray();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/orders - create a new order
// The order document directly embeds the items (snapshot of prices/names at the time of purchase)
app.post('/api/orders', async (req, res) => {
  try {
    const db = dbo.getDb();
    const { userId, items, totalAmount, shippingAddress } = req.body;

    const orderDocument = {
      userId: new ObjectId(userId),
      createdAt: new Date(),
      status: "NEW",
      totalAmount: totalAmount,
      shippingAddress: shippingAddress,
      // Here we store the exact details of the items at purchase time!
      items: items.map(item => ({
        productId: new ObjectId(item._id),
        name: item.name,
        price: item.price,
        quantity: item.quantity
      }))
    };

    const result = await db.collection('orders').insertOne(orderDocument);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/users - add a new user
app.post('/api/users', async (req, res) => {
  try {
    const db = dbo.getDb();
    const { name, email } = req.body;
    const newUser = { name, email, addresses: [] };
    const result = await db.collection('users').insertOne(newUser);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/users/:userId - delete a user
app.delete('/api/users/:userId', async (req, res) => {
  try {
    const db = dbo.getDb();
    const userId = req.params.userId;
    const result = await db.collection('users').deleteOne({ _id: new ObjectId(userId) });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products - add a new product
app.post('/api/products', async (req, res) => {
  try {
    const db = dbo.getDb();
    const { name, price, category, imageUrl, details } = req.body;
    const newProduct = { name, price: Number(price), category, imageUrl, details };
    const result = await db.collection('products').insertOne(newProduct);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/orders/:orderId/fulfill - mark order as fulfilled
app.put('/api/orders/:orderId/fulfill', async (req, res) => {
  try {
    const db = dbo.getDb();
    const orderId = req.params.orderId;
    const result = await db.collection('orders').updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { status: "COMPLETED" } }
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
