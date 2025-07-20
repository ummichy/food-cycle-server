const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;
const admin = require("firebase-admin");

const serviceAccount = require("./firebase-admin-service-key.json");

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

app.use(cors());

app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.oarqmbb.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// Collections (initialized after connection)
let serviceCollection;
let requestCollection;





admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});






// token

const verifyFireBaseToken = async (req, res, next) => {
  const authHeader = req.headers?.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'unauthorized access' })
  }

  const token = authHeader.split(' ')[1];
try {
    const decoded = await admin.auth().verifyIdToken(token);
    console.log('decoded token', decoded);
    req.decoded = decoded;
    next();

  }
  catch (error) {
    return res.status(401).send({ message: 'unauthorized access' })
  }
  
}










// Connect to MongoDB
async function run() {
  try {
    // await client.connect();
    console.log("Successfully connected to MongoDB!");
    const db = client.db("serviceDB");
    serviceCollection = db.collection("services");
    requestCollection = db.collection("requests");
  } catch (error) {
    console.error("MongoDB connection error:", error);
  }
}
run();

// --- Routes ---

// GET all services or filter by donor email
app.get('/services', async (req, res) => {
  try {
    const email = req.query.email;
    const query = email ? { donorEmail: email } : {};
    const result = await serviceCollection.find(query).toArray();
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST new service
app.post('/services', async (req, res) => {
  try {
    const newService = req.body;
    const result = await serviceCollection.insertOne(newService);
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to add service' });
  }
});

// PATCH update status of a service
app.patch('/services/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { status } = req.body;
    const result = await serviceCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// PUT full update of a service
app.put('/services/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const updatedData = req.body;
    const result = await serviceCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedData }
    );
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update service' });
  }
});

// DELETE a service
app.delete('/services/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await serviceCollection.deleteOne({ _id: new ObjectId(id) });
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete service' });
  }
});

// POST new food request
app.post('/requests', async (req, res) => {
  try {
    const request = req.body;
    const result = await requestCollection.insertOne(request);
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to add request' });
  }
});

// GET food requests (by user email from query param)
app.get('/requests', verifyFireBaseToken, async (req, res) => {
  const userEmail = req.query.email;
  if (userEmail !== req.decoded.email) {
        return res.status(403).message({ message: 'forbidden access' })
      }

  try {
    const userEmail = req.query.email;
    if (!userEmail) {
      return res.status(400).json({ error: 'Missing email parameter' });
    }

    const result = await requestCollection.find({ userEmail }).toArray();
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch requests' });
  }
});

// DELETE a request and restore service status
app.delete('/requests/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const request = await requestCollection.findOne({ _id: new ObjectId(id) });
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // Restore service status
    await serviceCollection.updateOne(
      { _id: new ObjectId(request.foodId) },
      { $set: { status: 'available' } }
    );

    // Delete request
    const deleteResult = await requestCollection.deleteOne({ _id: new ObjectId(id) });
    res.json({ success: true, deletedCount: deleteResult.deletedCount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to cancel request' });
  }
});

// Default route
app.get('/', (req, res) => {
  res.send('ServiceTrack server is running!');
});

// Start server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
