
Project Specification: Robust Web-based POS System
1. Project Overview
Build a professional, offline-capable Point of Sale (POS) application. The system must support multi-outlet inventory management, real-time synchronization, and a resilient "Offline-First" architecture for the sales terminal.
2. Tech Stack Recommendations
 * Frontend: React (Vite) for the POS Terminal (SPA is faster for local hardware) or Next.js for the Admin Dashboard.
 * State Management: TanStack Query (Server State) & Zustand (Local State).
 * Offline Database: Dexie.js (IndexedDB) – Crucial for storing products and transactions locally.
 * Backend: Node.js (NestJS) with TypeScript.
 * Primary Database: PostgreSQL (Drizzle ORM).
 * Communication: REST or GraphQL + WebSockets (for real-time stock updates across outlets).
 * Hardware Bridge: Web Serial API (for printers) or specialized libraries like react-to-print.
3. Core Feature Modules
Module A: Master Data Management (Admin)
 * Product Engine: CRUD for SKUs, Barcode support, Categories, Multi-UoM (Unit of Measure), and Variant Management (Parent-Child SKU relationship).
 * Pricing: Support for COGS (Cost of Goods Sold), Selling Price, and Tax inclusive/exclusive settings.
 * Organization: Multi-outlet and Warehouse management with location-specific stock levels.
Module B: The "Offline-First" Sales Terminal
 * Initial Sync: On login, the app fetches all products, customers, and settings into IndexedDB.
 * Checkout Flow:
   * Scan/Search -> Add to Cart.
   * Apply Discounts (Line-item or Global).
   * Select Payment (Cash, QRIS, Card, Split-payment).
   * Local Commit: Save transaction to IndexedDB immediately.
   * Background Sync: Attempt to push to server; if fails (offline), queue for retry.
 * Cart Features: Park/Suspend sale, Void items (with supervisor PIN), and Refund processing.
Module C: Shift & Cash Management
 * Shift Logic: Every transaction must be linked to a Shift_ID.
 * Flow: Open Shift (Input Starting Cash) -> Operational Period -> Close Shift (Manual Cash Counting vs System Record) -> Print Z-Report.
 * Petty Cash: Log "Cash In" and "Cash Out" (e.g., buying cleaning supplies) with reason codes.
Module D: Inventory & Audit Trail
 * Inventory Movements: Auto-deduct on sale, Manual Adjustments, and Stock Transfers between outlets.
 * Audit Log: Immutable ledger recording every price override, voided transaction, and stock change (Who, When, What, Why).
4. Application Flow (User Journey)
1. The Cashier Workflow
 * Login & Open Shift: User enters credentials -> Selects Outlet -> Inputs "Starting Cash".
 * The Sale: User scans items. System checks Local Stock. User selects "QRIS".
 * Completion: System generates a transaction ID -> Prints receipt -> Deducts Local IndexedDB Stock -> Triggers Background Sync to Central Server.
 * Closing: User performs "End of Day" count. System flags discrepancies > $0.00.
2. The Admin/Owner Workflow
 * Inventory Alert: Owner receives a "Low Stock" notification via Dashboard.
 * Reporting: Owner views "Gross Profit" report (Revenue minus COGS) filtered by Outlet or Cashier.
 * Audit: Owner reviews the "Void Log" to check for suspicious cashier activity.
5. Database Schema (Simplified Entity Relationship)
 * Users: id, name, role_id, outlet_id, pin_hash
 * Products: id, sku, name, barcode, cogs, price, tax_rate
 * Inventory: product_id, outlet_id, current_stock, min_threshold
 * Transactions: id, shift_id, customer_id, total_amount, tax, discount, payment_status, sync_status
 * Transaction_Items: transaction_id, product_id, qty, price_at_sale, cost_at_sale
 * Shifts: id, user_id, start_time, end_time, starting_cash, ending_cash_actual, status
6. Critical Logic for Claude Code
> "Claude, when implementing the sync logic, use a 'Last-Write-Wins' or 'Sequence-based' strategy to handle offline conflicts. For hardware integration, ensure the receipt layout is optimized for 58mm/80mm thermal printers using ESC/POS commands or standard CSS Print media queries."
> 
Would you like me to generate the initial Database Schema (Prisma/SQL) or the Frontend Component structure for the POS Terminal to get you started?
