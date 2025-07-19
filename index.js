const express = require('express');
const cors = require('cors');
const app = express();
const jwt = require('jsonwebtoken');
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cookieParser = require('cookie-parser');
require('dotenv').config();

app.use(cors({
  origin: ['http://localhost:5173'],
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// Middleware to verify JWT token from cookies
const verifyToken = (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).send({ message: 'unauthorized access' });
  }
  jwt.verify(token, process.env.JWT_ACCESS_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).send({ message: 'unauthorized access' });
    }
    req.decoded = decoded;
    next();
  });
};

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.oarqmbb.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    await client.connect();

    const serviceCollection = client.db("serviceDB").collection("services");
    const requestCollection = client.db("serviceDB").collection("requests");

    // GET all services or filter by donorEmail
    app.get('/services', async (req, res) => {
      const email = req.query.email;
      let query = {};
      if (email) {
        query = { donorEmail: email };
      }
      try {
        const result = await serviceCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error' });
      }
    });

    // POST a new service
    app.post('/services', async (req, res) => {
      const newService = req.body;
      try {
        const result = await serviceCollection.insertOne(newService);
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Failed to add service' });
      }
    });

    // PATCH update status of a service
    app.patch('/services/:id', async (req, res) => {
      const id = req.params.id;
      const status = req.body.status;
      try {
        const result = await serviceCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: { status } }
        );
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Failed to update status' });
      }
    });

    // PUT update entire service data
    app.put('/services/:id', async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      try {
        const result = await serviceCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedData }
        );
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Failed to update service' });
      }
    });

    // DELETE a service
    app.delete('/services/:id', async (req, res) => {
      const id = req.params.id;
      try {
        const result = await serviceCollection.deleteOne({ _id: new ObjectId(id) });
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Failed to delete service' });
      }
    });

    // POST a food request
    app.post('/requests', async (req, res) => {
      const request = req.body;
      try {
        const result = await requestCollection.insertOne(request);
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Failed to add request' });
      }
    });

    // GET all requests
    app.get('/requests', async (req, res) => {
      try {
        const result = await requestCollection.find().toArray();
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Failed to fetch requests' });
      }
    });

    // DELETE a request and update related service status to 'available'
    app.delete('/requests/:id', async (req, res) => {
      const id = req.params.id;
      try {
        const request = await requestCollection.findOne({ _id: new ObjectId(id) });
        if (!request) {
          return res.status(404).send({ message: 'Request not found' });
        }

        // Update service status
        await serviceCollection.updateOne(
          { _id: new ObjectId(request.foodId) },
          { $set: { status: 'available' } }
        );

        // Delete the request
        const deleteResult = await requestCollection.deleteOne({ _id: new ObjectId(id) });
        res.send({ success: true, deletedCount: deleteResult.deletedCount });
      } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: 'Failed to cancel request' });
      }
    });

    // JWT token generation route
    app.post('/jwt', (req, res) => {
      const { email } = req.body;
      if (!email) {
        return res.status(400).send({ message: "Email is required" });
      }
      const user = { email };
      const token = jwt.sign(user, process.env.JWT_ACCESS_SECRET, { expiresIn: "1h" });
      res.cookie('token', token, {
        httpOnly: true,
        secure: false, // Prod এ true হবে (HTTPS)
      });
      res.send({ success: true });
    });

    // Ping to verify MongoDB connection
    await client.db("admin").command({ ping: 1 });
    console.log("Successfully connected to MongoDB!");
  } catch (error) {
    console.error("MongoDB connection error:", error);
  }
}

// Start server after DB connection
async function startServer() {
  try {
    await run();
    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
  }
}
startServer();

// Default route
app.get('/', (req, res) => {
  res.send('ServiceTrack server is running!');
});
