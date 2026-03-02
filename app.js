import React, { useState, useEffect } from "react";
import {
  SafeAreaView,
  View,
  Text,
  Button,
  FlatList,
  Alert,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

// ⚙️ Firestore REST API base URL
// Replace YOUR_PROJECT_ID with your Firebase projectId
const FIREBASE_URL = "https://firestore.googleapis.com/v1/projects/chai-masthi/databases/(default)/documents/orders";

// 🫖 Predefined menu
const MENU = [
  { id: "milk", name: "Milk", price: 20 },
  { id: "tea", name: "Tea", price: 20 },
  { id: "mocktail", name: "Mocktail", price: 80 },
];

export default function App() {
  const [viewOrders, setViewOrders] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState([]);

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  const addToCart = (menuItem) => {
    setCart((prev) => {
      const existing = prev.find((p) => p.id === menuItem.id);
      if (existing) {
        return prev.map((p) =>
          p.id === menuItem.id ? { ...p, qty: p.qty + 1 } : p
        );
      }
      return [...prev, { ...menuItem, qty: 1 }];
    });
  };

  const removeFromCart = (itemId) => {
    setCart((prev) =>
      prev
        .map((p) => (p.id === itemId ? { ...p, qty: p.qty - 1 } : p))
        .filter((p) => p.qty > 0)
    );
  };

  // ✅ Place order using Firestore REST API
  const placeOrder = async () => {
    if (cart.length === 0) {
      Alert.alert("Empty Cart", "Add at least one item.");
      return;
    }
    setLoading(true);
    try {
      const orderData = {
        fields: {
          customerName: { stringValue: "Customer" },
          total: { integerValue: total },
          createdAt: { stringValue: new Date().toISOString() },
          items: {
            arrayValue: {
              values: cart.map((i) => ({
                mapValue: {
                  fields: {
                    id: { stringValue: i.id },
                    name: { stringValue: i.name },
                    price: { integerValue: i.price },
                    qty: { integerValue: i.qty },
                  },
                },
              })),
            },
          },
        },
      };

      await fetch(FIREBASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });

      Alert.alert("✅ Order placed!");
      setCart([]);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to place order");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fetch orders
  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch(FIREBASE_URL);
      const data = await res.json();

      if (data.documents) {
        const arr = data.documents.map((doc) => {
          const f = doc.fields;
          return {
            id: doc.name.split("/").pop(),
            customerName: f.customerName?.stringValue || "Customer",
            total: f.total?.integerValue || 0,
            createdAt: f.createdAt?.stringValue,
            items:
              f.items?.arrayValue?.values?.map((v) => ({
                name: v.mapValue.fields.name.stringValue,
                qty: v.mapValue.fields.qty.integerValue,
                price: v.mapValue.fields.price.integerValue,
              })) || [],
          };
        });
        setOrders(arr);
      } else {
        setOrders([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewOrders) fetchOrders();
  }, [viewOrders]);

  if (loading) return <Text style={{ margin: 50 }}>⏳ Loading...</Text>;

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      {viewOrders ? (
        <>
          <Text style={styles.heading}>📋 Orders</Text>
          <FlatList
            data={orders}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={{ fontWeight: "700" }}>{item.customerName}</Text>
                {item.items.map((it, idx) => (
                  <Text key={idx}>
                    • {it.name} x{it.qty} — ₹{it.price * it.qty}
                  </Text>
                ))}
                <Text style={{ marginTop: 5, fontWeight: "700" }}>
                  Total: ₹{item.total}
                </Text>
              </View>
            )}
            ListEmptyComponent={<Text>No orders found</Text>}
          />
        </>
      ) : (
        <>
          <Text style={styles.heading}>🫖 Menu</Text>

          <FlatList
            data={MENU}
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => (
              <View style={styles.menuRow}>
                <View>
                  <Text style={{ fontWeight: "700" }}>{item.name}</Text>
                  <Text>₹{item.price}</Text>
                </View>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => addToCart(item)}
                >
                  <Text style={{ color: "white" }}>Add</Text>
                </TouchableOpacity>
              </View>
            )}
          />

          <Text style={{ marginTop: 12, fontWeight: "700" }}>🛒 Cart</Text>
          <FlatList
            data={cart}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <View style={styles.cartRow}>
                <Text style={{ flex: 1 }}>
                  {item.name} x{item.qty}
                </Text>
                <Text style={{ width: 80, textAlign: "right" }}>
                  ₹{item.price * item.qty}
                </Text>
                <Button title="−" onPress={() => removeFromCart(item.id)} />
              </View>
            )}
            ListEmptyComponent={<Text style={{ color: "#666" }}>Empty</Text>}
          />

          <Text style={{ marginVertical: 8, fontWeight: "700" }}>
            Total: ₹{total}
          </Text>
          <Button title="✅ Place Order" onPress={placeOrder} />
        </>
      )}

      <View style={{ marginTop: 20 }}>
        <Button
          title={viewOrders ? "➕ Back to Menu" : "📋 View Orders"}
          onPress={() => setViewOrders(!viewOrders)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 22, fontWeight: "700", marginBottom: 10 },
  menuRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  addBtn: {
    backgroundColor: "#0b84ff",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  cartRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  card: {
    padding: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: "#fff8f0",
  },
});
