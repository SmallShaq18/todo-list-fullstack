const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("./models/userModel");
const Todo = require("./models/todoModel");
const {todoItemsValidator, registerValidator, loginValidator, updateItemsValidator} = require("./validators");
const authMW = require("./authMW");

const router = express.Router();

// Health check endpoint
router.get("/ping", (req, res) => {
  res.json({ message: "pong" });
});


// ===================== AUTH ROUTES =====================

// 🔹REGISTER
router.post("/register", async (req, res) => {
  try {
    console.log("Incoming data:", req.body);
    const { error, value } = registerValidator.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { username, email, password } = value;

    // check if username or email already exist
    const existingUser = await User.findOne({ 
      $or: [{ username }, { email }] 
    });
    if (existingUser) {
      return res.status(400).json({ error: "Username or Email already in use" });
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // create user
    const newUser = new User({
      username,
      email,
      password: hashedPassword
    });
    await newUser.save();

    // 👇 insert a default todo for new users
    try {
    const defaultTodo = await Todo.create({
      user: newUser._id,
      itemId: Date.now().toString(),
      text: "🚀 Launch the To-Do App",
      completed: true,
      time: new Date()
    });
    console.log("Todo:", defaultTodo);
    } catch (err) {
    console.error("Failed to insert default todo:", err);
    // but don’t return, just continue
    }

    // sign token
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    

console.log("Registering new user -> sending response:", {
  token,
  user: { id: newUser._id, username: newUser.username, email: newUser.email }
});
console.log("✅ Default todo created for:", newUser.username);


    
return res.status(201).json({ 
      token, 
      user: { id: newUser._id, username: newUser.username, email: newUser.email } 
    });
  } catch (err) {
    console.error("Register error:", err.message);
    return res.status(500).json({ error: "Server error" });
  }
});


// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { error, value } = loginValidator.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { identifier, password } = value;  // 👈 single field for email or username

    // find user by username OR email
    const user = await User.findOne({ 
      $or: [{ username: identifier }, { email: identifier }] 
    });
    if (!user) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    // check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    // sign token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    return res.json({ 
      token, 
      user: { id: user._id, username: user.username, email: user.email } 
    });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ error: "Server error" });
  }
});



// ===================== TODO ROUTES =====================


// Create todo
router.post("/", authMW, async (req, res) => {
    try {
    const { error, value } = todoItemsValidator.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    // Create todo tied to the logged-in user
    const newTodo = new Todo({ 
        text: value.text,
        itemId: value.itemId,
        user: req.user.id  // Attach the user ID from the token
     });

    await newTodo.save();
    res.json(newTodo);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get ALL todos for a user
router.get("/", authMW, async (req, res) => {
  try {
    const todos = await Todo.find({ user: req.user.id })
    .populate("user", "username email"); // only bring username + email
    res.json(todos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// // Get a single todo by itemId (but make sure it belongs to the logged-in user)
router.get("/:itemId", authMW, async (req, res) => {
    try {
    const todo = await Todo.findOne({ itemId: req.params.itemId, user: req.user.id });
    if (!todo) return res.status(404).json({ error: "Todo item not found" });
    res.json(todo);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// PUT update todo
router.put("/:itemId", authMW, async (req, res) => {
  try {
    const { error, value } = updateItemsValidator.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    //const updated = await Todo.findOneAndUpdate({ itemId: req.params.itemId, user: req.user.id }, value, { new: true });
    const updated = await Todo.findOneAndUpdate(
  { itemId: req.params.itemId, user: req.user.id },
  { $set: value },  // ✅ partial update
  { new: true }
);

    if (!updated) return res.status(404).json({ error: "Todo item not found" });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE todo
router.delete("/:itemId", authMW, async (req, res) => {
  try {
    const deleted = await Todo.findOneAndDelete({ itemId: req.params.itemId, user: req.user.id });
    if (!deleted) return res.status(404).json({ error: "Todo item not found" });

    res.json({ message: "Todo item deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


module.exports = router;
