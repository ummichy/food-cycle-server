const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion } = require('mongodb');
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

    // GET all services
    app.get('/services', async (req, res) => {
      const result = await serviceCollection.find().toArray();
      res.send(result);
    });

    //  POST a new service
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

// POST request
app.post('/requests', async (req, res) => {
  const request = req.body;
  const result = await requestCollection.insertOne(request);
  res.send(result);
});


// DELETE endpoint
app.delete('/services/:id', async (req, res) => {
  const id = req.params.id;
  const result = await serviceCollection.deleteOne({ _id: new ObjectId(id) });
  res.send(result);
});

// PUT endpoint
app.put('/services/:id', async (req, res) => {
  const id = req.params.id;
  const updatedData = req.body;
  const result = await serviceCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updatedData }
  );
  res.send(result);
});


    await client.db("admin").command({ ping: 1 });
    console.log("Successfully connected to MongoDB!");
  } finally {
    // Do not close the client here (keeps connection alive for server)
    // await client.close();
  }
}
run().catch(console.dir);

// Test root
app.get('/', (req, res) => {
  res.send('ServiceTrack server is running!');
});

// Start server
app.listen(port, () => {
  console.log(` Server is running on port ${port}`);
});