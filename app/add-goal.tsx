import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useBudgetGoals } from '@/contexts/BudgetGoalsContext';
import { useRouter } from 'expo-router';

export default function AddGoalScreen() {
    const { addGoal } = useBudgetGoals();
    const router = useRouter();
    const [name, setName] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [targetDate, setTargetDate] = useState('');

    const handleAddGoal = async () => {
        if (!name || !targetAmount) {
            Alert.alert('Error', 'Please enter a name and target amount.');
            return;
        }

        try {
            await addGoal({
                name,
                target_amount: parseFloat(targetAmount),
                target_date: targetDate || null,
                icon: null, // Optional fields
                color: null, // Optional fields
            });
            router.back();
        } catch (error) {
            console.error('Failed to add goal:', error);
            Alert.alert('Error', 'Failed to add goal. Please try again.');
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Add New Goal</Text>

            <TextInput
                style={styles.input}
                placeholder="Goal Name (e.g., New Car)"
                value={name}
                onChangeText={setName}
            />
            <TextInput
                style={styles.input}
                placeholder="Target Amount (e.g., 20000)"
                value={targetAmount}
                onChangeText={setTargetAmount}
                keyboardType="numeric"
            />
            <TextInput
                style={styles.input}
                placeholder="Target Date (YYYY-MM-DD)"
                value={targetDate}
                onChangeText={setTargetDate}
            />

            <TouchableOpacity style={styles.button} onPress={handleAddGoal}>
                <Text style={styles.buttonText}>Add Goal</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#F5F5F5',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 24,
    },
    input: {
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 8,
        marginBottom: 16,
        fontSize: 16,
    },
    button: {
        backgroundColor: '#4CAF50',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
