const jwt = require('jsonwebtoken');

const authMiddleware = function(req,res,next){
  const authHeader = req.headers.authorization;
  console.log("Authorization:", req.headers.authorization);
  if(!authHeader || !authHeader.startsWith("Bearer ")){
    return res.status(401).json({message:"Unauthorized"});
  }
  const token = req.headers.authorization.split(" ")[1];
  if(!token){
    return res.status(401).json({message:"Unauthorized"});
  }
  try{
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    
    next();
  }catch(error){
    console.error("Invalid Token",error);
    res.status(401).json({message:"Invalid Token"});
  }
}
console.log("Token verified");
module.exports = authMiddleware;
