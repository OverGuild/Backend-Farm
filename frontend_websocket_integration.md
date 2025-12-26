# Frontend WebSocket Integration Guide

This document provides a comprehensive guide for integrating the backend WebSocket events into the frontend application using `socket.io-client`.

## 1. Connection Details

The backend uses a dedicated namespace `/game` for all game-related real-time updates.

*   **URL:** `<BACKEND_URL>/game` (e.g., `http://localhost:3000/game`)
*   **Transport:** `websocket` (recommended)
*   **Authentication:** JWT Token required in the handshake auth object.

### Connection Example

```typescript
import { io, Socket } from "socket.io-client";

// Initialize socket connection
const socket: Socket = io("http://localhost:3000/game", {
  auth: {
    token: "YOUR_JWT_ACCESS_TOKEN", // Get this from login response
  },
  transports: ["websocket"], // Force WebSocket transport
  autoConnect: true,
});

socket.on("connect", () => {
  console.log("Connected to Game Server:", socket.id);
});

socket.on("connect_error", (err) => {
  console.error("Connection Error:", err.message);
});
```

---

## 2. Event Listeners

The backend emits the following events to the specific user's room (`user:<userId>`). The frontend should listen to these events to update the UI in real-time.

### A. Inventory Updates (`inventory_update`)

Triggered when items are added, removed, or updated in the user's inventory.

*   **Event Name:** `inventory_update`
*   **Payload:** Array of `InventoryItem` objects.

```typescript
interface InventoryItem {
  id: string;
  itemType: string; // e.g., "SEED_ALGAE", "SHOVEL"
  amount: number;
  location: "BACKPACK" | "STORAGE";
  // ... other item details
}

socket.on("inventory_update", (items: InventoryItem[]) => {
  console.log("Inventory Updated:", items);
  // UPDATE UI: Merge these items into the local inventory state
});
```

### B. Currency Updates (`currency_update`)

Triggered when the user's Gold or Gem balance changes (e.g., buying items, selling crops).

*   **Event Name:** `currency_update`
*   **Payload:** Object containing updated balances.

```typescript
interface CurrencyUpdate {
  gold: number;
  gem: number;
}

socket.on("currency_update", (data: CurrencyUpdate) => {
  console.log("Currency Updated:", data);
  // UPDATE UI: Update the gold/gem display
});
```

### C. Land Updates (`land_update`)

Triggered when new land is purchased or land properties change significantly.

*   **Event Name:** `land_update`
*   **Payload:** Array of `Land` objects.

```typescript
interface Land {
  id: string;
  plotIndex: number;
  soilQuality: {
    fertility: number;
    hydration: number;
  };
  plant: Plant | null;
  // ... other land details
}

socket.on("land_update", (lands: Land[]) => {
  console.log("Land Updated:", lands);
  // UPDATE UI: Update the specific land slots in the garden grid
});
```

### D. Plant Updates (`plant_update`)

Triggered when a plant's state changes (planted, watered, harvested, stage advanced).

*   **Event Name:** `plant_update`
*   **Payload:** Object containing the `landId` and the updated `plant` object.

```typescript
interface Plant {
  id: string;
  type: string;
  stage: "SEED" | "GERMINATION" | "MATURE" | "DEAD" | ...;
  waterBalance: number;
  // ... other plant stats
}

interface PlantUpdate {
  landId: string;
  plant: Plant;
}

socket.on("plant_update", (data: PlantUpdate) => {
  console.log(`Plant on Land ${data.landId} Updated:`, data.plant);
  // UPDATE UI: Find the land by landId and update its plant property
});
```

---

## 3. Best Practices

1.  **State Management:**
    *   Do not rely solely on sockets for initial state. Fetch the full `GET /garden`, `GET /inventory`, and `GET /user/profile` on app load.
    *   Use socket events to *patch* or *update* the local state store (e.g., Redux, Zustand, Context).

2.  **Reconnection:**
    *   `socket.io-client` handles reconnection automatically.
    *   However, if the token expires, you may need to update the `socket.auth.token` and call `socket.connect()` again after refreshing the token.

    ```typescript
    // E.g., on token refresh
    socket.auth.token = newToken;
    socket.disconnect().connect();
    ```

3.  **Clean Up:**
    *   Always remove event listeners or disconnect the socket when the component unmounts or the user logs out to prevent memory leaks and duplicate event handling.

    ```typescript
    useEffect(() => {
      // Setup listeners...
      return () => {
        socket.off("inventory_update");
        // ... remove other listeners
        socket.disconnect();
      };
    }, []);
    ```
