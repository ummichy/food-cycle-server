const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;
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

async function run() {
  try {
    await client.connect();

    const serviceCollection = client.db("serviceDB").collection("services");
    const requestCollection = client.db("serviceDB").collection("requests");

    // GET all services
    app.get('/services', async (req, res) => {
      const result = await serviceCollection.find().toArray();
      res.send(result);
    });

    // POST new service
    app.post('/services', async (req, res) => {
      const newService = req.body;
      const result = await serviceCollection.insertOne(newService);
      res.send(result);
    });

    // PATCH service status
    app.patch('/services/:id', async (req, res) => {
      const id = req.params.id;
      const status = req.body.status;
      const result = await serviceCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { status } }
      );
      res.send(result);
    });

    // PUT (Update) a service
    app.put('/services/:id', async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      const result = await serviceCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData }
      );
      res.send(result);
    });

    // DELETE a service
    app.delete('/services/:id', async (req, res) => {
      const id = req.params.id;
      const result = await serviceCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // POST a food request
    app.post('/requests', async (req, res) => {
      const request = req.body;
      const result = await requestCollection.insertOne(request);
      res.send(result);
    });

    // GET all requests
    app.get('/requests', async (req, res) => {
      const result = await requestCollection.find().toArray();
      res.send(result);
    });

    // ✅ DELETE a specific request by ID (for Cancel Request)
    app.delete('/requests/:id', async (req, res) => {
      const id = req.params.id;
      try {
        const result = await requestCollection.deleteOne({ _id: new ObjectId(id) });
        if (result.deletedCount === 1) {
          res.send({ success: true, message: 'Request deleted successfully.' });
        } else {
          res.status(404).send({ success: false, message: 'Request not found.' });
        }
      } catch (error) {
        console.error('Failed to delete request:', error);
        res.status(500).send({ success: false, error: 'Internal server error' });
      }
    });

    // Ping to confirm DB connection
    await client.db("admin").command({ ping: 1 });
    console.log("✅ Successfully connected to MongoDB!");
  } finally {
    // DB connection remains open
  }
}
run().catch(console.dir);

// Default route
app.get('/', (req, res) => {
  res.send('🎉 ServiceTrack server is running!');
});

// Start server
app.listen(port, () => {
  console.log(`🚀 Server is running on port ${port}`);
});
