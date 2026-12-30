import express, {type Express} from "express";
import { handleError } from "./middleware/error.middleware.js";
import superAdmin from "./routes/super-admin.routes.js";
import adminRouter from "./routes/admin.routes.js";
import cors from "cors";
import publicRouter from "./routes/public.routes.js";
import clientRouter from "./routes/client.routes.js";


const app: Express = express();

app.use(cors());
app.use(express.json());

app.use("/api/super-admin", superAdmin);
app.use("/api/admin", adminRouter)
app.use("/api", publicRouter, clientRouter);

app.use(handleError);

export default app;
