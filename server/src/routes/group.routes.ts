import { Router } from 'express';
import { getGroups, createGroup, getGroupPosts, createPost, joinGroup, leaveGroup, addComment, getPostComments, deletePost } from '../controllers/group.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, getGroups);
router.get('/:groupId/posts', authenticate, getGroupPosts);

router.use(authenticate);
router.post('/', createGroup);
router.post('/:groupId/posts', createPost);
router.post('/:groupId/join', joinGroup);
router.delete('/:groupId/leave', leaveGroup);
router.post('/posts/:postId/comments', addComment);
router.get('/posts/:postId/comments', getPostComments);
router.delete('/posts/:postId', deletePost);

export default router;
