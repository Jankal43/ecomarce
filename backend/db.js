const { MongoClient } = require('mongodb');

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017';
const client = new MongoClient(uri);

let dbConnection;

module.exports = {
  connectToServer: async function () {
    try {
      await client.connect();
      dbConnection = client.db('ecommerce_db');
      console.log('Successfully connected to MongoDB.');

      const usersCount = await dbConnection.collection('users').countDocuments();
      if (usersCount === 0) {
        console.log('Seeding initial data...');
        await dbConnection.collection('users').insertMany([
          {
            name: "Jan Kowalski",
            email: "jan.kowalski@example.com",
            addresses: [
              { street: "Kwiatowa 1", city: "Warszawa", isDefault: true },
              { street: "Polna 5", city: "Kraków", isDefault: false }
            ]
          },
          {
            name: "Anna Nowak",
            email: "anna.nowak@example.com",
            addresses: [
              { street: "Długa 12", city: "Poznań", isDefault: true }
            ]
          }
        ]);

        await dbConnection.collection('products').insertMany([
          {
            name: "Telewizor SuperHD 55\"",
            price: 2500,
            category: "Elektronika",
            details: {
              screenSize: 55,
              resolution: "4K",
              smartTv: true
            },
            imageUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQiNFidWzFTSfhFfVFzwcgUToD3ByqUhT44Tw&s"
          },
          {
            name: "Koszulka Bawełniana",
            price: 50,
            category: "Odzież",
            details: {
              size: "L",
              color: "Niebieski",
              material: "100% Bawełna"
            },
            imageUrl: "https://beta-narzedzia.pl/media/products/6bbbe942a5b86259baf50fe604e77120/images/thumbnail/big_7553n-foto-01.jpg?lm=1764929860"
          },
          {
            name: "Książka",
            price: 60,
            category: "Książki",
            details: {
              author: "John Banker",
              pages: 500,
              language: "PL"
            },
            imageUrl: "https://m.media-amazon.com/images/I/91hgdExbtiL.jpg"
          }
        ]);
        console.log('Seeding complete.');
      }
    } catch (err) {
      console.error('MongoDB connection error:', err);
    }
  },

  getDb: function () {
    return dbConnection;
  }
};
