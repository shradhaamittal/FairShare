/**
 * Dummy Payment Gateway Service
 *
 * Simulates a real payment provider (like Razorpay / Stripe).
 * Architecture is designed so this file is the ONLY thing that needs
 * to change when integrating a real gateway later.
 *
 * TEST CARDS:
 *  ❌  4111 1111 1111 1111  →  Always Declined
 *  ✅  Any other valid 16-digit number  →  Always Success
 */

const DECLINE_CARD = "4111111111111111";
const GATEWAY_DELAY_MS = 1500; // simulate network round-trip

/**
 * Generate a random mock transaction reference.
 */
const generateGatewayRef = () =>
    "TXN_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8).toUpperCase();

/**
 * Simulates processing a payment through an external gateway.
 *
 * @param {object} params
 * @param {string} params.orderId       - Internal order ID
 * @param {string} params.cardNumber    - Raw card number (digits only)
 * @param {string} params.cardHolder    - Cardholder name
 * @param {string} params.expiry        - MM/YY
 * @param {string} params.cvv           - 3-digit CVV
 * @param {number} params.amount        - Payment amount
 * @returns {Promise<{ success: boolean, transactionId?: string, error?: string }>}
 */
export const processPayment = async ({ orderId, cardNumber, cardHolder, expiry, cvv, amount }) => {
    // Strip spaces/dashes for comparison
    const rawCard = cardNumber.replace(/\D/g, "");

    // Basic validation
    if (!rawCard || rawCard.length < 13 || rawCard.length > 19) {
        return { success: false, error: "Invalid card number" };
    }
    if (!cardHolder || cardHolder.trim().length < 2) {
        return { success: false, error: "Invalid cardholder name" };
    }
    if (!expiry || !/^\d{2}\/\d{2}$/.test(expiry)) {
        return { success: false, error: "Invalid expiry date (MM/YY)" };
    }
    if (!cvv || !/^\d{3,4}$/.test(cvv)) {
        return { success: false, error: "Invalid CVV" };
    }

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, GATEWAY_DELAY_MS));

    // Simulate declined card
    if (rawCard === DECLINE_CARD) {
        return { success: false, error: "Card declined by issuer. Please try a different card." };
    }

    // All other cards succeed
    return {
        success: true,
        transactionId: generateGatewayRef(),
    };
};
