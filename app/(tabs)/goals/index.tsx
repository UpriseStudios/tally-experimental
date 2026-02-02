import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useBudgetGoals } from '@/contexts/BudgetGoalsContext';
import { Goal } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';

const GoalCard: React.FC<{ goal: Goal }> = ({ goal }) => {
    const percentage = (goal.current_amount / goal.target_amount) * 100;

    return (
        <View style={styles.goalCard}>
            <View style={styles.goalInfo}>
                <Text style={styles.goalName}>{goal.name}</Text>
                <Text style={styles.goalAmount}>${goal.current_amount.toFixed(2)} / ${goal.target_amount.toFixed(2)}</Text>
            </View>
            <View style={styles.progressBar}>
                <View style={[styles.progress, { width: `${percentage}%` }]} />
            </View>
        </View>
    );
};

export default function GoalsScreen() {
    const { goals, isLoading } = useBudgetGoals();

    if (isLoading) {
        return <Text>Loading...</Text>;
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Budget Goals</Text>
                <Link href="/add-goal" asChild>
                    <TouchableOpacity style={styles.addButton}>
                        <Ionicons name="add" size={24} color="white" />
                    </TouchableOpacity>
                </Link>
            </View>

            <FlatList
                data={goals}
                renderItem={({ item }) => <GoalCard goal={item} />}
                keyExtractor={(item) => item.id.toString()}
                ListEmptyComponent={<Text>No goals yet. Add one to get started!</Text>}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#F5F5F5',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    addButton: {
        backgroundColor: '#4CAF50',
        padding: 8,
        borderRadius: 50,
    },
    goalCard: {
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 8,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    goalInfo: {
        marginBottom: 8,
    },
    goalName: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    goalAmount: {
        fontSize: 16,
        color: '#666',
    },
    progressBar: {
        height: 10,
        backgroundColor: '#E0E0E0',
        borderRadius: 5,
    },
    progress: {
        height: '100%',
        backgroundColor: '#4CAF50',
        borderRadius: 5,
    },
});
