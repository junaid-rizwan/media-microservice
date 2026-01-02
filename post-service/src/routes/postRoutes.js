const express=require("express");
const router=express.Router();
const {creatPost,getAppPost,getPost,deletePost}=require("../controllers/postController");
const {authMiddleware}=require("../middleware/authMiddleware");

router.use(authMiddleware);



router.post("/create-post",creatPost);
router.get("/get-post",getAppPost);
router.get("/get-post/:id",getPost);
router.delete("/deletepost/:id",deletePost);




module.exports=router;