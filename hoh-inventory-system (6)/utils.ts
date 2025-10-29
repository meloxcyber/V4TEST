import { ItemType, InventoryItem } from './types';

export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16),
          }
        : null;
};

const generateAlphanumeric = (length: number): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

/**
 * Generates a descriptive base for a SKU from an item's name and type.
 * e.g., ("Air Jordan 1", "Sneaker") => "SNK-AJ1"
 */
export const generateSkuBase = (name: string, type: ItemType): string => {
    // For collectibles, return a unique base each time to ensure randomness.
    if (type === ItemType.COLLECTIBLE) {
        return `COL-${generateAlphanumeric(4)}`;
    }
    
    const words = name.trim().toUpperCase().split(' ').filter(w => w.length > 0);
    
    const abbreviation = words
        .map(word => {
            // If the word is a number, use it entirely.
            if (!isNaN(parseInt(word))) {
                return word;
            }
            // Otherwise, use the first letter.
            return word[0];
        })
        .join('');

    // Take the first 3-5 characters of the smart abbreviation.
    const namePart = abbreviation.slice(0, 5);

    switch (type) {
        case ItemType.SNEAKER:
            return `SNK-${namePart}`;
        case ItemType.STREETWEAR:
            return `STW-${namePart}`;
        case ItemType.TEXAS_MXRCH:
            return `TXM-${namePart}`;
        default:
            return `ITM-${namePart}`;
    }
};


/**
 * Finds the next available sequential number for a given SKU base.
 * Scans the inventory, finds the highest existing number, and returns the next one.
 */
export const findNextSkuNumber = (skuBase: string, inventory: InventoryItem[]): number => {
    const regex = new RegExp(`^${skuBase}-?(\\d+)$`);
    let maxNum = 0;

    for (const item of inventory) {
        const match = item.sku.match(regex);
        if (match && match[1]) {
            const num = parseInt(match[1], 10);
            if (num > maxNum) {
                maxNum = num;
            }
        }
    }
    return maxNum + 1;
};


/**
 * Generates a full, suggested custom SKU that is sequential and aware of existing inventory.
 */
export const generateCustomSku = (name: string, type: ItemType, inventory: InventoryItem[]): string => {
    const base = generateSkuBase(name, type);

    // Collectibles are unique and don't use sequential numbering.
    if (type === ItemType.COLLECTIBLE) {
        return base;
    }

    const nextNum = findNextSkuNumber(base, inventory);
    
    // Pad the number to 3 digits (e.g., 1 -> 001, 12 -> 012).
    const paddedNum = String(nextNum).padStart(3, '0');

    return `${base}-${paddedNum}`;
};

export const getTrackingUrl = (provider: string, trackingNumber: string): string => {
    const encodedTrackingNumber = encodeURIComponent(trackingNumber);
    switch (provider.toLowerCase()) {
        case 'ups':
            return `https://www.ups.com/track?tracknum=${encodedTrackingNumber}`;
        case 'usps':
            return `https://tools.usps.com/go/TrackConfirmAction?qtc_tLabels1=${encodedTrackingNumber}`;
        case 'fedex':
            return `https://www.fedex.com/fedextrack/?trknbr=${encodedTrackingNumber}`;
        case 'dhl':
            return `https://www.dhl.com/en/express/tracking.html?AWB=${encodedTrackingNumber}`;
        default:
            return `https://www.google.com/search?q=${encodedTrackingNumber}`;
    }
};