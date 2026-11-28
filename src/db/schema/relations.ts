import { relations } from "drizzle-orm";
import { user } from "./auth";
import { promoCodes } from "./engagement";
import { cities, deliveryZones } from "./locations";
import { foodCategories, foodItemOptions, foodItems, menuSections } from "./menu";
import { deliveries, deliveryRiders, orderItems, orderStatusHistory, orders, payments } from "./orders";
import { restaurantMembers, restaurants } from "./restaurants";

export const restaurantsRelations = relations(restaurants, ({ one, many }) => ({
  city: one(cities, { fields: [restaurants.cityId], references: [cities.id] }),
  zone: one(deliveryZones, { fields: [restaurants.zoneId], references: [deliveryZones.id] }),
  members: many(restaurantMembers),
  sections: many(menuSections),
  items: many(foodItems),
  orders: many(orders),
}));

export const restaurantMembersRelations = relations(restaurantMembers, ({ one }) => ({
  restaurant: one(restaurants, { fields: [restaurantMembers.restaurantId], references: [restaurants.id] }),
  user: one(user, { fields: [restaurantMembers.userId], references: [user.id] }),
}));

export const deliveryZonesRelations = relations(deliveryZones, ({ one }) => ({
  city: one(cities, { fields: [deliveryZones.cityId], references: [cities.id] }),
}));

export const menuSectionsRelations = relations(menuSections, ({ one, many }) => ({
  restaurant: one(restaurants, { fields: [menuSections.restaurantId], references: [restaurants.id] }),
  items: many(foodItems),
}));

export const foodItemsRelations = relations(foodItems, ({ one, many }) => ({
  restaurant: one(restaurants, { fields: [foodItems.restaurantId], references: [restaurants.id] }),
  section: one(menuSections, { fields: [foodItems.menuSectionId], references: [menuSections.id] }),
  category: one(foodCategories, { fields: [foodItems.foodCategoryId], references: [foodCategories.id] }),
  options: many(foodItemOptions),
}));

export const foodItemOptionsRelations = relations(foodItemOptions, ({ one }) => ({
  item: one(foodItems, { fields: [foodItemOptions.foodItemId], references: [foodItems.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(user, { fields: [orders.customerId], references: [user.id] }),
  restaurant: one(restaurants, { fields: [orders.restaurantId], references: [restaurants.id] }),
  promo: one(promoCodes, { fields: [orders.promoCodeId], references: [promoCodes.id] }),
  items: many(orderItems),
  history: many(orderStatusHistory),
  payments: many(payments),
  delivery: one(deliveries, { fields: [orders.id], references: [deliveries.orderId] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));

export const orderStatusHistoryRelations = relations(orderStatusHistory, ({ one }) => ({
  order: one(orders, { fields: [orderStatusHistory.orderId], references: [orders.id] }),
  changedByUser: one(user, { fields: [orderStatusHistory.changedBy], references: [user.id] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));

export const deliveryRidersRelations = relations(deliveryRiders, ({ one, many }) => ({
  user: one(user, { fields: [deliveryRiders.userId], references: [user.id] }),
  deliveries: many(deliveries),
}));

export const deliveriesRelations = relations(deliveries, ({ one }) => ({
  order: one(orders, { fields: [deliveries.orderId], references: [orders.id] }),
  rider: one(deliveryRiders, { fields: [deliveries.riderId], references: [deliveryRiders.id] }),
}));
