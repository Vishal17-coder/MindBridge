import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';

export const getGroups = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const groups = await prisma.supportGroup.findMany({
            include: {
                _count: { select: { posts: true, members: true } },
                members: userId ? { where: { userId } } : false
            }
        });

        // Transform to include isJoined flag
        const transformed = groups.map(g => ({
            ...g,
            isJoined: g.members?.length > 0,
            members: undefined // Remove members array to keep payload lean
        }));

        res.json(transformed);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching groups' });
    }
};

export const createGroup = async (req: AuthRequest, res: Response) => {
    try {
        const { name, description, category } = req.body;
        // Only admins can create groups? For now let anyone or just seeds.
        // Let's allow users to create for MVP or just assume seeds.
        // We'll allow creation.

        const group = await prisma.supportGroup.create({
            data: { name, description, category }
        });
        res.status(201).json(group);
    } catch (error) {
        res.status(500).json({ message: 'Error creating group' });
    }
}

export const getGroupPosts = async (req: Request, res: Response) => {
    try {
        const { groupId } = req.params;
        if (!groupId) return res.status(400).json({ message: 'GroupId is required' });

        const posts = await prisma.groupPost.findMany({
            where: { groupId: groupId as string },
            include: {
                author: {
                    select: {
                        id: true,
                        profile: {
                            select: { firstName: true, lastName: true, avatarUrl: true }
                        }
                    }
                },
                _count: { select: { comments: true } }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(posts);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching posts' });
    }
}

export const createPost = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { groupId } = req.params;
        const { title, content, isAnonymous } = req.body;

        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        const post = await prisma.groupPost.create({
            data: {
                groupId: groupId as string,
                authorId: userId as string,
                title,
                content,
                isAnonymous: isAnonymous || false
            }
        });
        res.status(201).json(post);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creating post' });
    }
}

export const joinGroup = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { groupId } = req.params;

        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        const membership = await prisma.groupMembership.upsert({
            where: { userId_groupId: { userId, groupId: groupId as string } },
            update: {},
            create: { userId, groupId: groupId as string }
        });

        res.status(200).json(membership);
    } catch (error) {
        res.status(500).json({ message: 'Error joining group' });
    }
};

export const leaveGroup = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { groupId } = req.params;

        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        await prisma.groupMembership.delete({
            where: { userId_groupId: { userId, groupId: groupId as string } }
        });

        res.status(200).json({ message: 'Left group' });
    } catch (error) {
        res.status(500).json({ message: 'Error leaving group' });
    }
};

export const addComment = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { postId } = req.params;
        const { content } = req.body;

        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        const comment = await prisma.comment.create({
            data: {
                content,
                postId: postId as string,
                userId
            },
            include: {
                user: {
                    select: {
                        profile: {
                            select: { firstName: true, lastName: true, avatarUrl: true }
                        }
                    }
                }
            }
        });

        res.status(201).json(comment);
    } catch (error) {
        res.status(500).json({ message: 'Error adding comment' });
    }
};

export const getPostComments = async (req: Request, res: Response) => {
    try {
        const { postId } = req.params;

        const comments = await prisma.comment.findMany({
            where: { postId: postId as string },
            include: {
                user: {
                    select: {
                        profile: {
                            select: { firstName: true, lastName: true, avatarUrl: true }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'asc' }
        });

        res.json(comments);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching comments' });
    }
};

export const deletePost = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const postId = req.params.postId as string;

        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        // Verify ownership
        const post = await prisma.groupPost.findUnique({ where: { id: postId } });
        if (!post) return res.status(404).json({ message: 'Post not found' });
        if (post.authorId !== userId) return res.status(403).json({ message: 'Forbidden: You can only delete your own posts' });

        // Delete comments first due to relation constraint
        await prisma.comment.deleteMany({ where: { postId } });
        await prisma.groupPost.delete({ where: { id: postId } });

        res.status(200).json({ message: 'Post deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting post' });
    }
};
