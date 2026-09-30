import express from "express";
import aboutUsRoutes from "./hospitalRoutes/aboutUs.routes.js";
import bedRoutes from "./hospitalRoutes/bed.routes.js";
import branchRoutes from "./hospitalRoutes/branch.routes.js";
import careerRoutes from "./hospitalRoutes/career.routes.js";
import contactRoutes from "./hospitalRoutes/contact.routes.js";
import departmentRoutes from "./hospitalRoutes/department.routes.js";
import doctorRoutes from "./hospitalRoutes/doctor.routes.js";
import emergencyServiceRoutes from "./hospitalRoutes/emergencyService.routes.js";
import facilityRoutes from "./hospitalRoutes/facility.routes.js";
import wardRoutes from "./hospitalRoutes/ward.routes.js";
import aiRoutes from "./hospitalRoutes/ai.routes.js";
import authRouter from "./hospitalRoutes/auth.route.js";
import uploadRoutes from "./upload.routes.js"
import testimonialRoutes from './hospitalRoutes/testimonial.routes.js'
import searchRoutes from './hospitalRoutes/search.routes.js'
import emergencyNumberRoutes from './hospitalRoutes/emergencyNumber.routes.js';
import findNearestRoutes from './hospitalRoutes/findNearest.routes.js';

// import categoryRoutes from './pharmacyRoutes/category.routes.js'
// import orderRoutes from './pharmacyRoutes/order.route.js'
// import productRoutes from './pharmacyRoutes/product.routes.js'
// import productVariantRoutes from './pharmacyRoutes/productVariant.routes.js'
// import pharmacySearchRoutes from './pharmacyRoutes/search.routes.js'
import pharmacyContactRoutes from '../routes/medicalRoutes/pharmacyContact.routes.js';
import pharmacyTestimonialRoutes from '../routes/medicalRoutes/pharmacyTestimonial.routes.js';
import pharmacyAboutUsRoutes from '../routes/medicalRoutes/pharmacyAboutUs.routes.js';

import categoryRouter from "../routes/medicalRoutes/category.route.js";
import homeRouter from "../routes/medicalRoutes/home.routes.js";
import galleryRouter from "../routes/medicalRoutes/gallery.routes.js";
import productRouter from "../routes/medicalRoutes/product.route.js";
import inventoryRouter from "../routes/medicalRoutes/inventory.route.js";
import orderRouter from "../routes/medicalRoutes/order.route.js";
import findNearestPharmacyRoutes from "./medicalRoutes/findNearest.routes.js";


const router = express.Router();

router.use("/auth", authRouter);

router.use("/hp/about-us", aboutUsRoutes);
router.use("/hp/beds", bedRoutes);
router.use("/hp/branches", branchRoutes);
router.use("/hp/careers", careerRoutes);
router.use("/hp/departments", departmentRoutes);
router.use("/hp/doctors", doctorRoutes);
router.use("/hp/wards", wardRoutes);
router.use("/hp/emergency-services", emergencyServiceRoutes);
router.use("/hp/facilities", facilityRoutes);
router.use("/hp/contact", contactRoutes);
router.use("/hp/hospital-data", aiRoutes);
router.use('/hp/testimonials', testimonialRoutes)
router.use("/hp/search", searchRoutes);
router.use("/hp/emergency-number", emergencyNumberRoutes);
router.use("/hp/hospitals/nearest", findNearestRoutes);

// router.use('/ms/categories', categoryRoutes);
// router.use('/ms/orders', orderRoutes);
// router.use('/ms/products', productRoutes);
// router.use('/ms/product-variants', productVariantRoutes)
// router.use('/ms/search', pharmacySearchRoutes);
router.use('/ms/contact', pharmacyContactRoutes);
router.use('/ms/nearest', findNearestPharmacyRoutes);
router.use('/ms/testimonials', pharmacyTestimonialRoutes);
router.use('/ms/about-us', pharmacyAboutUsRoutes);


router.use("/ms/categories", categoryRouter);
router.use("/ms/products", productRouter);
router.use("/ms/inventory", inventoryRouter);
router.use("/ms/orders", orderRouter);
router.use("/ms/medical-profile", homeRouter);
router.use("/ms/gallery", galleryRouter);

router.use("/upload", uploadRoutes)
export default router;
