import { protectedProcedure, publicProcedure, router } from "../index";
import { tripRouter } from "./trip.router";

import { tripCalendarRouter } from "./trip-calendar.router";
import { tripProgramRouter } from "./trip-program.router";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  privateData: protectedProcedure.query(({ ctx }) => {
    return {
      message: "This is private",
      user: ctx.session.user,
    };
  }),
  trip: tripRouter,
  tripCalendar: tripCalendarRouter,
  tripProgram: tripProgramRouter,
});
export type AppRouter = typeof appRouter;
