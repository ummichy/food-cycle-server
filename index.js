const express = require('express');
const cors = require('cors');
const app = express();
const jwt = require('jsonwebtoken');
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

   app.post('/jwt', async (req, res) => {
        const {email} = req.body ;
        const user = {email}
        const token = jwt.sign(user,'secret',{expiresIn:"1h"});
        res.send({token})
      });

    // POST new service
    app.post('/services', async (req, res) => {
      const newService = req.body;
      const result = await serviceCollection.insertOne(newService);
      res.send(result);
    });

    // PATCH status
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

    // DELETE a request and set related food status to 'available'
    app.delete('/requests/:id', async (req, res) => {
      const id = req.params.id;

      

      try {
        const request = await requestCollection.findOne({ _id: new ObjectId(id) });
        if (!request) {
          return res.status(404).send({ message: 'Request not found' });
        }

        // Update related food's status back to 'available'
        await serviceCollection.updateOne(
          { _id: new ObjectId(request.foodId) },
          { $set: { status: 'available' } }
        );

        // Delete the request
        const deleteResult = await requestCollection.deleteOne({ _id: new ObjectId(id) });

        res.send({ success: true, deletedCount: deleteResult.deletedCount });
      } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: 'Failed to cancel request', error });
      }
    });

    // Ping to confirm DB connection
    await client.db("admin").command({ ping: 1 });
    console.log("Successfully connected to MongoDB!");
  } finally {
    // keep connection open
  }
}

run().catch(console.dir);

// Default route
app.get('/', (req, res) => {
  res.send('ServiceTrack server is running!');
});

// Start server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
