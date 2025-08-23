const Joi = require('joi');

const registerSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required(),
    email: Joi.string().email().max(100).required(),
    password: Joi.string().min(6).max(128).required(),
    firstName: Joi.string().max(100).optional(),
    lastName: Joi.string().max(100).optional()
});

const loginSchema = Joi.object({
    login: Joi.string().required(),
    password: Joi.string().required()
});

const profileUpdateSchema = Joi.object({
    firstName: Joi.string().max(100).optional(),
    lastName: Joi.string().max(100).optional(),
    email: Joi.string().email().max(100).optional()
});

const passwordChangeSchema = Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).max(128).required()
});

module.exports = {
    registerSchema,
    loginSchema,
    profileUpdateSchema,
    passwordChangeSchema
};