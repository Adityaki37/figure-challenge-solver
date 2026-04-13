
/**
 * session_decoder.ts
 * 
 * Logic to decode the 'wo_session' sessionStorage item found in the Figure Challenge.
 * 
 * Key: WO_2024_CHALLENGE
 * Algorithm: Base64 Decode -> XOR Decrypt -> JSON Parse
 */

import { fileURLToPath } from "node:url";

const XOR_KEY = "WO_2024_CHALLENGE";

/**
 * Decrypts an XOR-encrypted string using a key.
 * @param input The input string (already decoded from Base64 if needed, though this function takes raw chars)
 * @param key The XOR key
 */
export function xorDecrypt(input: string, key: string): string {
    let output = "";
    for (let i = 0; i < input.length; i++) {
        const charCode = input.charCodeAt(i);
        const keyChar = key.charCodeAt(i % key.length);
        output += String.fromCharCode(charCode ^ keyChar);
    }
    return output;
}

/**
 * Decodes the wo_session value.
 * @param base64Token The value from sessionStorage['wo_session']
 */
export function decodeSession(base64Token: string): unknown | null {
    try {
        // 1. Base64 Decode
        const decodedString = Buffer.from(base64Token, "base64").toString("binary");

        // 2. XOR Decrypt
        const decrypted = xorDecrypt(decodedString, XOR_KEY);

        // 3. JSON Parse
        return JSON.parse(decrypted);
    } catch (e) {
        console.error("Failed to decode session:", e);
        return null;
    }
}

// Example usage / Test block
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    console.log("Session Decoder Utility");
    console.log("------------------------");

    // Check for command line argument
    const arg = process.argv[2];
    if (arg) {
        console.log("Decoding provided token...");
        const result = decodeSession(arg);
        console.log("Result:", JSON.stringify(result, null, 2));
    } else {
        console.log("No token provided. Usage: npx tsx session_decoder.ts <BASE64_TOKEN>");
    }
}
