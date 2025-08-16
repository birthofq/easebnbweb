// backend/config/swagger.js
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Khomphy API',
      version: '1.0.0',
      description:
        'A comprehensive vacation rental platform API similar to Airbnb',
      contact: {
        name: 'Khomphy Development Team',
        email: 'dev@khomphy.com',
        url: 'https://github.com/birthofq/khomphyweb',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url:
          process.env.NODE_ENV === 'production'
            ? 'https://api.khomphy.com'
            : 'http://localhost:5000',
        description:
          process.env.NODE_ENV === 'production'
            ? 'Production server'
            : 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token in the format: Bearer <token>',
        },
      },
      schemas: {
        User: {
          type: 'object',
          required: ['firstName', 'lastName', 'email', 'password'],
          properties: {
            _id: {
              type: 'string',
              description: 'Unique identifier for the user',
            },
            firstName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: "User's first name",
            },
            lastName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: "User's last name",
            },
            email: {
              type: 'string',
              format: 'email',
              description: "User's email address",
            },
            password: {
              type: 'string',
              minLength: 8,
              description: "User's password (hashed when stored)",
            },
            role: {
              type: 'string',
              enum: ['guest', 'host', 'admin'],
              default: 'guest',
              description: "User's role in the system",
            },
            isVerified: {
              type: 'boolean',
              default: false,
              description: "Whether user's email is verified",
            },
            avatar: {
              type: 'string',
              description: "URL to user's profile picture",
            },
            phone: {
              type: 'string',
              description: "User's phone number",
            },
            dateOfBirth: {
              type: 'string',
              format: 'date',
              description: "User's date of birth",
            },
            bio: {
              type: 'string',
              maxLength: 500,
              description: "User's biography",
            },
            language: {
              type: 'string',
              default: 'en',
              description: "User's preferred language",
            },
            currency: {
              type: 'string',
              default: 'USD',
              description: "User's preferred currency",
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'When the user was created',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'When the user was last updated',
            },
            lastLogin: {
              type: 'string',
              format: 'date-time',
              description: 'When the user last logged in',
            },
          },
        },
        Property: {
          type: 'object',
          required: [
            'title',
            'description',
            'location',
            'price',
            'capacity',
            'propertyType',
            'host',
          ],
          properties: {
            _id: {
              type: 'string',
              description: 'Unique identifier for the property',
            },
            title: {
              type: 'string',
              minLength: 10,
              maxLength: 100,
              description: 'Property title',
            },
            description: {
              type: 'string',
              minLength: 50,
              maxLength: 1000,
              description: 'Detailed property description',
            },
            location: {
              type: 'object',
              required: ['street', 'city', 'state', 'country', 'zipCode'],
              properties: {
                street: { type: 'string' },
                city: { type: 'string' },
                state: { type: 'string' },
                country: { type: 'string' },
                zipCode: { type: 'string' },
                coordinates: {
                  type: 'object',
                  properties: {
                    latitude: { type: 'number' },
                    longitude: { type: 'number' },
                  },
                },
              },
            },
            price: {
              type: 'number',
              minimum: 1,
              description: 'Price per night in USD',
            },
            capacity: {
              type: 'object',
              required: ['guests', 'bedrooms', 'beds', 'bathrooms'],
              properties: {
                guests: { type: 'integer', minimum: 1 },
                bedrooms: { type: 'integer', minimum: 0 },
                beds: { type: 'integer', minimum: 1 },
                bathrooms: { type: 'number', minimum: 0.5 },
              },
            },
            propertyType: {
              type: 'string',
              enum: [
                'apartment',
                'house',
                'condo',
                'villa',
                'cabin',
                'cottage',
                'loft',
                'other',
              ],
              description: 'Type of property',
            },
            amenities: {
              type: 'array',
              items: {
                type: 'string',
                enum: [
                  'wifi',
                  'parking',
                  'pool',
                  'gym',
                  'kitchen',
                  'washer',
                  'dryer',
                  'ac',
                  'heating',
                  'tv',
                  'pets_allowed',
                ],
              },
              description: 'Available amenities',
            },
            images: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  url: { type: 'string' },
                  publicId: { type: 'string' },
                  caption: { type: 'string' },
                },
              },
              description: 'Property images',
            },
            host: {
              type: 'string',
              description: 'ID of the host user',
            },
            isActive: {
              type: 'boolean',
              default: true,
              description: 'Whether the property is active',
            },
            isArchived: {
              type: 'boolean',
              default: false,
              description: 'Whether the property is archived',
            },
            averageRating: {
              type: 'number',
              minimum: 0,
              maximum: 5,
              description: 'Average rating from reviews',
            },
            reviewCount: {
              type: 'integer',
              minimum: 0,
              description: 'Number of reviews',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Booking: {
          type: 'object',
          required: [
            'property',
            'guest',
            'checkIn',
            'checkOut',
            'guests',
            'totalPrice',
          ],
          properties: {
            _id: {
              type: 'string',
              description: 'Unique identifier for the booking',
            },
            property: {
              type: 'string',
              description: 'ID of the booked property',
            },
            guest: {
              type: 'string',
              description: 'ID of the guest who made the booking',
            },
            checkIn: {
              type: 'string',
              format: 'date',
              description: 'Check-in date',
            },
            checkOut: {
              type: 'string',
              format: 'date',
              description: 'Check-out date',
            },
            guests: {
              type: 'integer',
              minimum: 1,
              description: 'Number of guests',
            },
            totalPrice: {
              type: 'number',
              minimum: 0,
              description: 'Total booking price',
            },
            status: {
              type: 'string',
              enum: [
                'pending',
                'confirmed',
                'cancelled',
                'completed',
                'refunded',
              ],
              default: 'pending',
              description: 'Booking status',
            },
            paymentStatus: {
              type: 'string',
              enum: ['pending', 'paid', 'failed', 'refunded'],
              default: 'pending',
              description: 'Payment status',
            },
            specialRequests: {
              type: 'string',
              maxLength: 500,
              description: 'Special requests from guest',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Review: {
          type: 'object',
          required: ['booking', 'property', 'guest', 'rating', 'comment'],
          properties: {
            _id: {
              type: 'string',
              description: 'Unique identifier for the review',
            },
            booking: {
              type: 'string',
              description: 'ID of the associated booking',
            },
            property: {
              type: 'string',
              description: 'ID of the reviewed property',
            },
            guest: {
              type: 'string',
              description: 'ID of the guest who wrote the review',
            },
            rating: {
              type: 'integer',
              minimum: 1,
              maximum: 5,
              description: 'Rating from 1 to 5',
            },
            comment: {
              type: 'string',
              minLength: 10,
              maxLength: 1000,
              description: 'Review comment',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false,
            },
            message: {
              type: 'string',
              description: 'Error message',
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        Success: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true,
            },
            message: {
              type: 'string',
              description: 'Success message',
            },
            data: {
              type: 'object',
              description: 'Response data',
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./routes/*.js', './models/*.js'],
};

const specs = swaggerJsdoc(options);

const swaggerOptions = {
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info .title { color: #FF5A5F }
    .swagger-ui .scheme-container { background: #fafafa; border: 1px solid #d9d9d9 }
  `,
  customSiteTitle: 'Khomphy API Documentation',
  customfavIcon: '/favicon.ico',
};

module.exports = {
  specs,
  swaggerUi,
  swaggerOptions,
};
