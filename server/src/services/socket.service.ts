import { Server, Socket } from 'socket.io';
import { matchmakingService } from './matchmaking.service';
import prisma from '../config/prisma';

export class SocketService {
    private io: Server;

    constructor(io: Server) {
        this.io = io;
        this.initialize();
    }

    initialize() {
        this.io.on('connection', (socket: Socket) => {
            console.log('User connected:', socket.id);

            socket.on('join_queue', (data: { userId: string, topics: string[] }) => {
                const { userId, topics } = data;

                // Try to find a match instantly (simplified)
                // Or add to queue and having a poller/event trigger match
                // Here we'll add to queue then check for match
                matchmakingService.addToQueue(socket.id, userId, topics);

                const match = matchmakingService.findMatch(socket.id);

                if (match) {
                    // Create a room
                    const roomId = `room_${socket.id}_${match.socketId}`;
                    socket.join(roomId);
                    this.io.sockets.sockets.get(match.socketId)?.join(roomId);

                    // Notify both
                    this.io.to(roomId).emit('match_found', { roomId, peerId: 'anonymous' });

                    console.log(`Match found: ${roomId}`);
                }
            });

            socket.on('peer_message', (data: { roomId: string, message: string }) => {
                socket.to(data.roomId).emit('peer_message', {
                    message: data.message,
                    senderId: 'peer', // In anonymous chat, we don't send real ID
                    timestamp: new Date().toISOString()
                });
            });

            socket.on('webrtc_offer', (data: { roomId: string, sdp: any }) => {
                socket.to(data.roomId).emit('webrtc_offer', { sdp: data.sdp });
            });

            socket.on('webrtc_answer', (data: { roomId: string, sdp: any }) => {
                socket.to(data.roomId).emit('webrtc_answer', { sdp: data.sdp });
            });

            socket.on('webrtc_ice_candidate', (data: { roomId: string, candidate: any }) => {
                socket.to(data.roomId).emit('webrtc_ice_candidate', { candidate: data.candidate });
            });

            socket.on('leave_room', (data: { roomId: string }) => {
                socket.to(data.roomId).emit('peer_disconnected');
                socket.leave(data.roomId);
            });

            socket.on('disconnect', () => {
                console.log('User disconnected:', socket.id);
                matchmakingService.removeFromQueue(socket.id);
                // Ideally handle active room disconnection too
            });
        });
    }
}
