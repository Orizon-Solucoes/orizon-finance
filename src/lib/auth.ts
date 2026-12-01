import {config} from "dotenv";
config({path:".env.local"});
config();
import {createHash} from "node:crypto";
import {betterAuth} from "better-auth";
import {admin} from "better-auth/plugins";
import {db} from "@/lib/db";

// A chave fica estável entre deploys e não exige uma variável adicional na Vercel.
// Ela é derivada do segredo já existente do banco; trocar DB_PASSWORD invalida sessões.
const authSecret=process.env.BETTER_AUTH_SECRET||(
  process.env.DB_PASSWORD
    ? createHash("sha256").update("orizon-finance:better-auth:v1:").update(process.env.DB_PASSWORD).digest("hex")
    : ""
);
if(authSecret.length<32)throw new Error("Configure DB_PASSWORD com uma senha forte para inicializar a autenticação.");
export const auth=betterAuth({appName:"Orizon Finance",database:db(),secret:authSecret,baseURL:process.env.BETTER_AUTH_URL,emailAndPassword:{enabled:true,disableSignUp:true,minPasswordLength:10},session:{expiresIn:60*60*24*7,updateAge:60*60*24},rateLimit:{enabled:true,window:60,max:10},advanced:{useSecureCookies:process.env.NODE_ENV==="production"},trustedOrigins:[process.env.BETTER_AUTH_URL||"http://localhost:3000"],plugins:[admin()]});
