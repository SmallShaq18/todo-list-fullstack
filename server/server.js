//GET REQUIRED DEPENDENCIES
const express = require("express");
const dotenv = require("dotenv");  
const mongoose = require("mongoose");
const cors = require("cors");


//CONFIGS and MW
dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());

//CONNECT TO DB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
  console.log("MongoDB connected"); })
  .catch((error) => {
  console.error("MongoDB connection error:", error);
});

// Mount all routes
const routes = require("./routes");
app.use("/api", routes);


//LISTEN FOR REQUESTS
app.listen(5000, () => {
  console.log("Server is listening on port 5000");
});
