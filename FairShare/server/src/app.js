import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import userRouter from "./routes/user.routes.js"
import expenseRouter from "./routes/expense.routes.js"
import groupRouter from "./routes/group.routes.js"
import notificationRouter from "./routes/notification.routes.js"
import activityRouter from "./routes/activity.routes.js"
import whatsappRouter from "./routes/whatsapp.routes.js"
import paymentRouter from "./routes/payment.routes.js"
import statsRouter from "./routes/stats.routes.js"

const app = express();

app.use(cors({
    origin:process.env.CORS_ORIGIN,
    credentials:true
}))

app.use(express.json({limit:"16kb"}))
app.use(express.urlencoded({extended:true})) 
app.use(express.static("public")) 
app.use(cookieParser())   

app.use("/api/v1/users",userRouter)
app.use("/api/v1/expenses",expenseRouter)
app.use("/api/v1/groups",groupRouter)
app.use("/api/v1/notifications",notificationRouter)
app.use("/api/v1/activities",activityRouter)
app.use("/api/webhooks/whatsapp",whatsappRouter)
app.use("/api/v1/payments",paymentRouter)
app.use("/api/v1/stats",statsRouter)

// Global Error Handler to return standard JSON instead of Express HTML
app.use((err, req, res, next) => {
    console.error("Global Error Handler caught:", err);
    const statusCode = err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    return res.status(statusCode).json({
        success: false,
        message,
        errors: err.errors || []
    });
});

export { app };