import { z } from "zod";

export const authenticateSchema = z.object({
  apiKey: z.string().min(1, "API key is required"),
});

export type AuthenticateFormValues = z.infer<typeof authenticateSchema>;
