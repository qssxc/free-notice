const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/', (req, res) => {
    res.render('login');
});

router.get('/signup', (req, res) => {
    res.render('signup');
});

router.post('/login', (req, res) => {
    const { email, password } = req.body; 
    
    const query = 'SELECT * FROM users WHERE email = ? AND password = ?'; 
    db.query(query, [email, password], (err, results) => {
        if (err) throw err;

        if (results.length > 0) {
            const user = results[0];
            req.session.user = user; 

            if (user.email === 'admin@example.com') { 
                res.redirect('/admin');
            } else {
                res.redirect('/notice');
            }
        } else {
            res.render('login', { error: 'Invalid email or password' }); 
        }
    });
});

router.post('/signup', (req, res) => {
    const { username, email, password } = req.body; 
    
    const query = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
    
    db.query(query, [username, email, password], (err, results) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.render('signup', { error: 'Username or Email is already registered.' });
            }
            throw err;
        }
        res.redirect('/');
    });
});

router.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.redirect('/notice');
        }
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
});

module.exports = router;