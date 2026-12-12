/**
 * Ceilings shared between a form and the route that validates it.
 *
 * Kept here rather than in the route because importing a route module into a
 * client component drags the whole server file -- Prisma included -- into the
 * browser bundle. Kept out of the component because then the form and the
 * server would each hold their own number and drift apart, which is how a
 * form comes to accept what the server will refuse.
 */
export const MAX_PRODUCT_IMAGES = 40;
