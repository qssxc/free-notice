const express = require('express');
const router = express.Router();
const db = require('../config/db'); 

const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/'); 
    }
    next();
};

router.get('/', async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10; 
        const offset = (page - 1) * limit;

        const countQuery = 'SELECT COUNT(*) AS count FROM posts';
        const [countResult] = await db.promise().query(countQuery);
        
        const totalPosts = countResult[0].count;
        const totalPages = Math.ceil(totalPosts / limit);

        const dataQuery = `
            SELECT p.id, p.title, p.views, p.type, p.created_at, u.username AS author 
            FROM posts p
            JOIN users u ON p.user_id = u.id
            WHERE p.type = 'free'
            ORDER BY p.created_at DESC 
            LIMIT ? OFFSET ?
        `;
        const [posts] = await db.promise().query(dataQuery, [limit, offset]); 

        res.render('notice/notice-list', {
            title: '자유게시판',
            user: req.session.user || null,
            posts: posts,
            currentPage: page,
            totalPages: totalPages
        });

    } catch (err) {
        console.error('Error fetching posts:', err);
        next(err); 
    }
});

router.post('/', requireAuth, async (req, res, next) => {
    try {
        const userId = req.session.user.id; 
        const { title, content, type = 'free' } = req.body; 
        
        const query = 'INSERT INTO posts (user_id, title, content, type) VALUES (?, ?, ?, ?)';
        await db.promise().query(query, [userId, title, content, type]);

        res.redirect('/notice');
    } catch (err) {
        console.error('Error adding post:', err);
        next(err);
    }
});

router.get('/edit/:id', requireAuth, async (req, res, next) => {
    const postId = req.params.id;
    const postQuery = `
            SELECT p.*, u.username AS author 
            FROM posts p
            JOIN users u ON p.user_id = u.id
            WHERE p.id = ?
        `;
    const [postResults] = await db.promise().query(postQuery, [postId]);
    const post = postResults[0]; 
    
    res.render('notice/notice-update', { 
        title: '게시물 수정',
        user: req.session.user,
        post: post 
    });
});


router.get('/write', requireAuth, (req, res) => {
    res.render('notice/notice-edit', {
        title: '새 글 작성',
        user: req.session.user,
        post: null 
    });
});

router.get('/import', async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10; 
        const offset = (page - 1) * limit;

        const countQuery = 'SELECT COUNT(*) AS count FROM posts';
        const [countResult] = await db.promise().query(countQuery);
        
        const totalPosts = countResult[0].count;
        const totalPages = Math.ceil(totalPosts / limit);

        const dataQuery = `
            SELECT p.id, p.title, p.views, p.type, p.created_at, u.username AS author 
            FROM posts p
            JOIN users u ON p.user_id = u.id 
            WHERE p.type = 'notice'
            ORDER BY p.created_at DESC 
            LIMIT ? OFFSET ?
        `;
        const [posts] = await db.promise().query(dataQuery, [limit, offset]); 

        res.render('notice/notice-import', { 
            title: '공지사항 목록 (Imported)', 
            user: req.session.user || null, 
            posts: posts,
            currentPage: page,
            totalPages: totalPages
        });

    } catch (err) {
        console.error('Error fetching posts:', err);
        next(err); 
    }
});



router.post('/delete/:id', requireAuth, async (req, res, next) => {
    const postId = req.params.id;
    const userId = req.session.user.id;
    
    try {
        const query = 'DELETE FROM posts WHERE id = ? AND user_id = ?';
        const [results] = await db.promise().query(query, [postId, userId]);

        
        res.redirect('/notice');
    } catch (err) {
        console.error('Error deleting post:', err);
        next(err);
    }
});

router.post('/update/:id', requireAuth, async (req, res, next) => {
    const postId = req.params.id;
    const userId = req.session.user.id;
    const { title, content } = req.body;
    
    try {
        const query = 'UPDATE posts SET title=?, content = ? WHERE id = ? AND user_id = ?';
        const [results] = await db.promise().query(query, [title,content,postId, userId]);

        
        res.redirect('/notice');
    } catch (err) {
        console.error('Error deleting post:', err);
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    const postId = req.params.id;
    try {
        const updateViewsQuery = 'UPDATE posts SET views = views + 1 WHERE id = ?';
        await db.promise().query(updateViewsQuery, [postId]);

        const postQuery = `
            SELECT p.*, u.username AS author 
            FROM posts p
            JOIN users u ON p.user_id = u.id
            WHERE p.id = ?
        `;
        const [postResults] = await db.promise().query(postQuery, [postId]);

        res.render('notice/notice-detail', {
            title: postResults[0].title,
            user: req.session.user || null,
            post: postResults[0]
        });

    } catch (err) {
        console.error('Error viewing post:', err);
        next(err);
    }
});

module.exports = router;