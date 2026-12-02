const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Customer = require("../models/customer");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createToken = (customerId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign({ customerId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

const registerCustomer = async (req, res) => {
  const fullName =
    typeof req.body.fullName === "string" ? req.body.fullName.trim() : "";
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const { password } = req.body;

  if (!fullName || !emailPattern.test(email)) {
    return res.status(400).json({
      message: "Please enter your name and a valid email address.",
    });
  }

  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({
      message: "Password must be at least 8 characters long.",
    });
  }

  try {
    const existingCustomer = await Customer.findOne({ email }).select("_id");
    if (existingCustomer) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const customer = await Customer.create({
      fullName,
      email,
      password: hashedPassword,
    });

    return res.status(201).json({
      message: "Account created successfully. Please sign in.",
      customer: {
        id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    console.error("Customer registration error:", error);
    return res.status(500).json({ message: "Unable to create your account." });
  }
};

const loginCustomer = async (req, res) => {
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const { password } = req.body;

  if (!emailPattern.test(email) || typeof password !== "string" || !password) {
    return res.status(400).json({
      message: "Please enter a valid email address and password.",
    });
  }

  try {
    const customer = await Customer.findOne({ email }).select("+password");
    if (!customer || !(await bcrypt.compare(password, customer.password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = createToken(customer._id.toString());
    return res.status(200).json({
      message: "Signed in successfully.",
      token,
      customer: {
        id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
      },
    });
  } catch (error) {
    console.error("Customer login error:", error);
    return res.status(500).json({ message: "Unable to sign in right now." });
  }
};

module.exports = {
  registerCustomer,
  loginCustomer,
};
