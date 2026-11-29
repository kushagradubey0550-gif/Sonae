const User = require('../models/user');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');


const registerHandler = async function(req, res) {
  try{
    // Handle user registration logic here
    console.log(req.body);
    const { name, email, password } = req.body;
    //check if user already exists
    let existingUser = await User.findOne({ email});
    if(existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    //hash password
    let hash = await bcrypt.hash(password, 10);

    let user = new User({
      name,
      email,
      password: hash
    });
    await user.save();
    res.status(201).json({ message: 'User created successfully' });
  }
  catch(error) {
    console.error('Error during user registration:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

const loginHandler = async function(req,res){
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    const ismatch = await bcrypt.compare(password,user.password);
    if(!ismatch){
      return res.status(400).json({ message: 'Invalid email or password' });
    }else{
      const token = jwt.sign({ id:user._id}, process.env.JWT_SECRET, { expiresIn: '30d' });
      res.status(200).json({
        message: 'Login successful',
        token,
        user: { name: user.name, email: user.email }
      });
    }
  }catch(error){
    console.error("Invalid Credential", error.message);
    res.status(500).json({message:"Invalid Credential"});
  }
}

// GET /api/auth/me – returns the signed-in user's name and email.
const meHandler = async function(req, res){
  try {
    const user = await User.findById(req.user.id).select('name email');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(200).json({ user: { name: user.name, email: user.email } });
  } catch (error) {
    console.error('Error fetching current user:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}



module.exports = { registerHandler, loginHandler, meHandler };