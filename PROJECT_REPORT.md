# Project Report: InnoReva Blood Bank Management System

## 1. Project Overview
**App Name:** InnoReva
**Purpose:** A digital ecosystem to streamline blood donation and inventory management.
**The Problem:** Traditional blood donation processes are often slow and lack transparency. Finding specific blood groups in emergencies can take hours, which is often too late.
**The Solution:** InnoReva connects donors, receivers, hospitals, and NGOs in real-time. It provides a centralized platform for blood requests, inventory tracking, and location-based donor discovery.

---

## 2. Tech Stack
*   **Frontend:** React Native (Expo) with TypeScript for cross-platform mobile development.
*   **Backend:** Node.js + Express.js for building a scalable RESTful API.
*   **Database:** MongoDB Atlas (Cloud NoSQL database) for flexible data storage.
*   **Authentication:** JWT (JSON Web Tokens) for secure, stateless session management.
*   **Networking:** Axios for handling HTTP requests between frontend and backend.
*   **Utilities:**
    *   `bcryptjs`: For secure password hashing.
    *   `expo-location`: For capturing real-time user coordinates.
    *   `AsyncStorage`: For local persistence of authentication tokens.

---

## 3. Features Implemented
*   **Multi-Role System:** Distinct dashboards and workflows for Donors, Receivers, Hospitals, NGOs, and Admins.
*   **Smart Authentication:** Secure Login and a 2-step Registration process.
*   **Location Integration:** Automatic capturing of Latitude/Longitude during registration to enable proximity-based searches.
*   **Inventory Management:** Hospitals can view and update their blood stock levels in real-time.
*   **Request System:** A centralized feed where users can post and view urgent blood requirements.
*   **Dynamic UI:** A premium, responsive design with custom components like `BloodGroupPill` and `LoadingOverlay`.

---

## 4. Backend Explanation
*   **Folder Structure:**
    *   `/models`: Mongoose schemas for Users, Requests, Inventory, and Transfers.
    *   `/routes`: Modular API endpoints (e.g., `auth.js`, `users.js`, `inventory.js`).
    *   `/middleware`: Security layers like `auth.js` to protect private routes.
*   **Routes:**
    *   `POST /api/auth/register`: Handles user creation and coordinate storage.
    *   `POST /api/auth/login`: Validates credentials and returns a JWT.
    *   `GET /api/inventory`: Fetches live blood stock data.
*   **Data Flow:** The backend acts as a bridge. It receives requests from the mobile app, interacts with the MongoDB cluster, performs business logic (like hashing or distance calculation), and sends back structured JSON responses.

---

## 5. Frontend Explanation
*   **Navigation:** Uses React Navigation (Stack and Tab navigators) to handle transitions between auth screens and dashboards.
*   **State Management:** Implemented using **React Context API** (`AppProvider`). This stores the current user's data, authentication status, and global app state, reducing the need for repetitive API calls.
*   **API Service:** A centralized `services/api.ts` file manages the Base URL and Axios interceptors, ensuring every request automatically includes the user's token.
*   **Screen Structure:**
    *   `RegisterScreen`: A multi-step form with validation and location capture.
    *   `DonorDashboard`: A glanceable view of donor stats and nearby requests.
    *   `HospitalDashboard`: Tools for managing life-saving inventory.

---

## 6. Issues Faced & Fixes
1.  **Network Connectivity:** Mobile emulators and physical devices couldn't connect to `localhost`.
    *   *Fix:* Updated the API service to use the machine's local IPv4 address (e.g., `192.168.109.12`).
2.  **Geolocation Accuracy:** Location fetching was sometimes slow or failed on certain devices.
    *   *Fix:* Implemented `Location.requestForegroundPermissionsAsync` and used `Accuracy.Balanced` for a reliable result.
3.  **Schema Mismatch:** Frontend was sending location data as `lat/lng` while the backend initially didn't support those fields.
    *   *Fix:* Updated the `User` model and the registration route to properly destructure and store these coordinates.

---

## 7. Current Status
*   **Working:** Auth flow, Location capture, Dashboard routing, Inventory management, Profile updates.
*   **In Progress:** Live map visualization of donors, Real-time push notifications.
*   **Planned:** Integrated payment gateway for NGO donations, Advanced analytics for hospital blood usage.

---

## 8. Future Improvements
*   **Real-time Notifications:** Alerting donors immediately when a match is needed within 5km.
*   **Chat System:** Direct communication between donors and hospitals.
*   **AI Insights:** Predicting blood demand based on regional health trends.

---

## 9. Demo Flow (How to Present)
1.  **Introduction:** Briefly explain the "InnoReva" concept.
2.  **Registration:** Show the 2-step registration. Highlight the automatic location fetching.
3.  **Login:** Log in with the new account.
4.  **Dashboard:** Navigate through the dashboard. Show the different data shown to a Donor vs a Hospital.
5.  **Data Verification:** (Optional) Show the MongoDB Atlas dashboard to prove the data is being stored in the cloud in real-time.
6.  **Conclusion:** Summarize the impact this app can have on healthcare.
