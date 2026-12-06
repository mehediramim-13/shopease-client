import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const customerSignupSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().min(1, "Email is required").email("Enter a valid email address"),
    phone: z
      .string()
      .min(11, "Enter a valid Bangladesh phone number"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your password"),
    terms: z.boolean().refine((v) => v, "You must accept the terms"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const sellerSignupSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().min(1, "Email is required").email("Enter a valid email address"),
    phone: z.string().min(11, "Enter a valid Bangladesh phone number"),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    shopName: z.string().min(2, "Shop name must be at least 2 characters"),
    shopDescription: z.string().max(500, "Description must be under 500 characters").optional(),
    division: z.string().optional(),
    district: z.string().min(2, "District is required"),
    businessAddress: z.string().min(5, "Enter a business address"),
    tradeLicence: z.string().optional(),
    nid: z.string().optional(),
    agree: z.boolean().refine((v) => v, "You must accept the seller terms"),
  })
  .refine((v) => !v.password || v.password.length >= 8, {
    message: "Password must be at least 8 characters",
    path: ["password"],
  })
  .refine((v) => !v.password || v.confirmPassword === v.password, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type CustomerSignupValues = z.infer<typeof customerSignupSchema>;
export type SellerSignupValues = z.infer<typeof sellerSignupSchema>;
