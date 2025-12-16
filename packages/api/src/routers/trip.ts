import prisma from "@ithvir/db";
import { protectedProcedure, publicProcedure, router } from "../index";

export const tripRouter = router({
  getAll: publicProcedure.query(async () => {
    return await prisma.trip.findMany({
      orderBy: {
        id: "asc",
      },
    });
  }),
});
