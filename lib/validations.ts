import { z } from "zod";

export const registerSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    phone: z
      .string()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian phone number")
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string(),
    role: z.enum(["BUYER", "FARMER", "BULK_BUYER"], {
      error: "Please select a role",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().min(3, "Please enter your email or phone number"),
  password: z.string().min(1, "Password is required"),
});

export const productSchema = z.object({
  name: z.string().min(2, "Product name is required").max(100),
  category: z.string().min(1, "Category is required"),
  description: z.string().max(500).optional(),
  price: z
    .number({ error: "Price must be a number" })
    .positive("Price must be greater than 0")
    .max(100000, "Price seems too high"),
  quantity: z
    .number({ error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .positive("Quantity must be greater than 0"),
  unit: z.enum(["kg", "g", "piece", "dozen", "bundle", "litre", "packet"]),
  image: z.string().optional().or(z.literal("")),
  harvestDate: z.string().optional().or(z.literal("")),
  status: z.enum(["AVAILABLE", "LIMITED", "UNAVAILABLE"]).default("AVAILABLE"),
});

export const productUpdateSchema = productSchema.extend({
  quantity: z
    .number({ error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .min(0, "Quantity cannot be negative"),
});

export const orderSchema = z.object({
  farmerId: z.string().min(1),
  fulfillmentMethod: z.enum(["PICKUP", "LOCAL_DELIVERY"]).default("PICKUP"),
  paymentMethod: z.enum(["COD", "UPI"]).default("COD"),
  paymentReference: z.string().max(100).optional(),
  preferredDate: z.string().optional().or(z.literal("")),
  notes: z.string().max(1000).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive("Quantity must be at least 1"),
      })
    )
    .min(1, "Order must have at least one item")
    .max(100, "Order cannot exceed 100 line items"),
});

export const reviewSchema = z.object({
  orderId: z.string().min(1),
  farmerId: z.string().min(1),
  productId: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

export const bulkRequestSchema = z.object({
  productName: z.string().min(2, "Product name is required"),
  quantity: z
    .number({ error: "Quantity must be a number" })
    .int()
    .positive("Quantity must be greater than 0"),
  unit: z.string().min(1, "Unit is required"),
  maxPrice: z
    .number({ error: "Max price must be a number" })
    .positive("Price must be greater than 0"),
  requiredDate: z.string().min(1, "Required date is needed"),
  maxDistance: z.number().positive().optional(),
  notes: z.string().max(500).optional(),
});

export const farmProfileSchema = z.object({
  farmName: z.string().min(2, "Farm name is required").max(100),
  description: z.string().max(1000).optional(),
  address: z.string().min(5, "Address is required"),
  farmingPractices: z.string().max(500).optional(),
  coverImage: z.string().optional().or(z.literal("")),
  profileImage: z.string().optional().or(z.literal("")),
  upiId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/, "Enter a valid UPI ID (e.g. farm@okaxis)")
    .optional()
    .or(z.literal("")),
  latitude: z.number().finite().min(-90).max(90).optional().nullable(),
  longitude: z.number().finite().min(-180).max(180).optional().nullable(),
  establishedYear: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear())
    .optional(),
});

export const orderStatusPatchSchema = z.object({
  status: z
    .enum([
      "REQUESTED",
      "ACCEPTED",
      "PREPARING",
      "READY",
      "COMPLETED",
      "REJECTED",
      "CANCELLED",
    ])
    .optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED"]).optional(),
});

export const productStockPatchSchema = z
  .object({
    quantity: z.number().int().min(0).max(1_000_000).optional(),
    delta: z.number().int().min(-100_000).max(100_000).optional(),
    status: z.enum(["AVAILABLE", "LIMITED", "UNAVAILABLE"]).optional(),
  })
  .refine(
    (d) =>
      d.quantity !== undefined || d.delta !== undefined || d.status !== undefined,
    { message: "At least one field (quantity, delta, or status) is required" }
  );

export const adminUserPatchSchema = z.object({
  userId: z.string().min(1).max(128),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

export const adminFarmerVerifySchema = z.object({
  verified: z.boolean(),
  verificationStatus: z
    .enum(["PENDING", "VERIFIED", "REJECTED", "MORE_INFO_REQUESTED"])
    .optional(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(32, "Invalid reset token").max(256),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().trim().email("Valid email is required").max(255),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
  website: z.string().max(200).optional(), // Honeypot field (must stay empty)
  turnstileToken: z.string().max(4096).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type OrderInput = z.infer<typeof orderSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type BulkRequestInput = z.infer<typeof bulkRequestSchema>;
export type FarmProfileInput = z.infer<typeof farmProfileSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
