import {config} from "dotenv";
config({path:".env.local"});
config();
import {betterAuth} from "better-auth";
import {admin} from "better-auth/plugins";
import {db} from "@/lib/db";
if(!process.env.BETTER_AUTH_SECRET||process.env.BETTER_AUTH_SECRET.length<32)throw new Error("BETTER_AUTH_SECRET deve ter pelo menos 32 caracteres.");
export const auth=betterAuth({appName:"Orizon Finance",database:db(),secret:process.env.BETTER_AUTH_SECRET,baseURL:process.env.BETTER_AUTH_URL,emailAndPassword:{enabled:true,disableSignUp:true,minPasswordLength:10},session:{expiresIn:60*60*24*7,updateAge:60*60*24},rateLimit:{enabled:true,window:60,max:10},advanced:{useSecureCookies:process.env.NODE_ENV==="production"},trustedOrigins:[process.env.BETTER_AUTH_URL||"http://localhost:3000"],plugins:[admin()]});
