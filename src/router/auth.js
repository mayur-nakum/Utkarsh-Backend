import express from "express";
import validation from "../middleware/validation.js";
import wrapCatch from "../utils/wrapCatch.js";
import { loginShcema, OtpSchema, signupSchema } from "../utils/userSchema.js";
import { getMe, login, logout, refresh, signup, verify } from "../controllers/auth.js";
import { isLogin } from "../middleware/isLogin.js";

const router = express.Router();

router.post("/signup", validation(signupSchema), wrapCatch(signup));
router.post("/verify", validation(OtpSchema), wrapCatch(verify));
router.post("/login", validation(loginShcema), wrapCatch(login));
router.post("/refresh", wrapCatch(refresh));
router.post("/logout", isLogin, wrapCatch(logout));
router.get("/get-me", isLogin, wrapCatch(getMe));

export default router;