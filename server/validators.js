const Joi = require("joi");
//const { use } = require("react");

// schema for todo items validation
// For POST (create)
const todoItemsValidator = Joi.object({
  text: Joi.string().required(),
  time: Joi.string().required(),
  completed: Joi.boolean().default(false),
  itemId: Joi.string().required()
});

// For PUT/PATCH (update)
const updateItemsValidator = Joi.object({
  text: Joi.string().optional(),
  time: Joi.string().optional(),
  completed: Joi.boolean().optional(),
});


//schema for todo register
const registerValidator = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().max(1024).required(),
  password: Joi.string().min(6).required()
});

// schema for user login (single identifier field)
const loginValidator = Joi.object({
  identifier: Joi.string().min(3).max(1024).required(), // can be username OR email
  password: Joi.string().min(6).required()
});

module.exports = { todoItemsValidator, registerValidator, loginValidator, updateItemsValidator };
