import React from 'react';
import { Pressable, Text, View } from 'react-native';

// Un écran plante: un message clair et un bouton, jamais une page blanche. Aucun thème ni langue ici: ils ont pu causer la panne.
// Le panier et les commandes sont sur l'appareil: ils ne sont pas perdus.
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    const line = { fontSize: 17, lineHeight: 26, color: '#26301A', textAlign: 'center' } as const;
    return (
      <View testID="crash" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28, backgroundColor: '#FAF6E9' }}>
        <Text style={line}>Un problème est survenu. Votre commande est gardée.</Text>
        <Text style={line}>حدث خطأ. طلبك محفوظ.</Text>
        <Text style={line}>Something went wrong. Your order is saved.</Text>
        <Pressable testID="crash-retry" accessibilityRole="button" onPress={() => this.setState({ failed: false })} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 30, borderRadius: 999, backgroundColor: '#4A6A1C' }}>
          <Text style={{ ...line, color: '#FFFFFF', fontWeight: '600' }}>Réessayer · أعد المحاولة · Retry</Text>
        </Pressable>
      </View>
    );
  }
}
