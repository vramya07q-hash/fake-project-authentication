
-- =====================================================
-- FAKE PRODUCT AUTHENTICATION
-- PostgreSQL Database Schema
-- Version: 1.0.0
-- =====================================================

-- =====================================================
-- 1. USERS TABLE
-- Stores admin, manufacturer and customer accounts
-- =====================================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,

    email VARCHAR(255) UNIQUE NOT NULL,

    password_hash TEXT NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('admin', 'manufacturer', 'customer')),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =====================================================
-- 2. MANUFACTURERS TABLE
-- Stores manufacturer company information
-- =====================================================

CREATE TABLE IF NOT EXISTS manufacturers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE RESTRICT,

    company_name VARCHAR(200) NOT NULL,

    company_email VARCHAR(255),

    phone VARCHAR(30),

    address TEXT,

    is_verified BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =====================================================
-- 3. PRODUCTS TABLE
-- Stores registered product information
-- =====================================================

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    manufacturer_id UUID NOT NULL
        REFERENCES manufacturers(id) ON DELETE RESTRICT,

    name VARCHAR(200) NOT NULL,

    description TEXT,

    serial_number VARCHAR(150) NOT NULL UNIQUE,

    category VARCHAR(100),

    image_url TEXT,

    product_hash VARCHAR(66),

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked')),

    manufactured_at DATE,

    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =====================================================
-- 4. BLOCKCHAIN RECORDS TABLE
-- Stores blockchain transaction information
-- =====================================================

CREATE TABLE IF NOT EXISTS blockchain_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL UNIQUE
        REFERENCES products(id) ON DELETE RESTRICT,

    transaction_hash VARCHAR(100),

    contract_address VARCHAR(100),

    block_number BIGINT,

    product_hash VARCHAR(66) NOT NULL,

    network_name VARCHAR(100) DEFAULT 'localhost',

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'failed')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =====================================================
-- 5. SCANS TABLE
-- Stores QR scanning and verification history
-- =====================================================

CREATE TABLE IF NOT EXISTS scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID
        REFERENCES products(id) ON DELETE SET NULL,

    scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    result VARCHAR(30) NOT NULL
        CHECK (
            result IN (
                'authentic',
                'invalid',
                'revoked',
                'suspicious',
                'unregistered'
            )
        ),

    ip_address INET,

    user_agent TEXT
);


-- =====================================================
-- 6. REPORTS TABLE
-- Stores suspicious product reports
-- =====================================================

CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID
        REFERENCES products(id) ON DELETE SET NULL,

    description TEXT NOT NULL,

    reporter_email VARCHAR(255),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN ('pending', 'reviewed', 'resolved')
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =====================================================
-- 7. DATABASE INDEXES
-- Improve database query performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_users_email
ON users(email);

CREATE INDEX IF NOT EXISTS idx_products_serial
ON products(serial_number);

CREATE INDEX IF NOT EXISTS idx_products_manufacturer
ON products(manufacturer_id);

CREATE INDEX IF NOT EXISTS idx_products_status
ON products(status);

CREATE INDEX IF NOT EXISTS idx_scans_product
ON scans(product_id);

CREATE INDEX IF NOT EXISTS idx_scans_date
ON scans(scanned_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_status
ON reports(status);

CREATE INDEX IF NOT EXISTS idx_blockchain_tx
ON blockchain_records(transaction_hash);


-- =====================================================
-- DATABASE SCHEMA COMPLETED
-- 6 TABLES + INDEXES
-- =====================================================

