import prisma from '../config/prisma';

interface QueueUser {
  socketId: string;
  userId: string;
  topics?: string[];
}

class MatchmakingService {
  private queue: QueueUser[] = [];

  addToQueue(socketId: string, userId: string, topics: string[]) {
    // Check if already in queue
    if (this.queue.find(u => u.userId === userId)) {
        return;
    }
    this.queue.push({ socketId, userId, topics });
    console.log(`User ${userId} added to matchmaking queue. Queue size: ${this.queue.length}`);
  }

  removeFromQueue(socketId: string) {
    this.queue = this.queue.filter(u => u.socketId !== socketId);
    console.log(`Socket ${socketId} removed from queue. Queue size: ${this.queue.length}`);
  }

  findMatch(socketId: string): QueueUser | null {
    const user = this.queue.find(u => u.socketId === socketId);
    if (!user) return null;

    // Simple FIFO match for now, or match by topic if implemented
    // Excluding self
    const potentialMatch = this.queue.find(u => u.socketId !== socketId);
    
    if (potentialMatch) {
        // Remove both from queue
        this.removeFromQueue(socketId);
        this.removeFromQueue(potentialMatch.socketId);
        return potentialMatch;
    }

    return null;
  }
}

export const matchmakingService = new MatchmakingService();
