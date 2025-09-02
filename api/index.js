
const Express = require("express");
const MongoClient = require("mongodb").MongoClient;
const cors = require("cors");
const bodyParser = require('body-parser');
const { ObjectId } = require("mongodb");
const multer = require("multer");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");
const axios = require("axios"); 
const app = Express();
app.use(cors());
app.use(bodyParser.json());

const PDFDocument = require('pdfkit');
const { PassThrough } = require('stream');

const { GoogleGenerativeAI } = require("@google/generative-ai");
const genAI = new GoogleGenerativeAI("AIzaSyDmVFuQFUx32isKq4Rjn8ZQDwMhZCLYpuU");
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });


const CONNECTION_STRING = "mongodb+srv://admin:Sihvavrsm%40123@cluster0.h88ro.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
const DATABASENAME = "sih";
let database;

// Set up multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // Limit file size to 10MB
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type, only images are allowed!'), false);
        }
    }
});

// Connect to MongoDB
async function connectToMongoDB() {
    try {
        const client = await MongoClient.connect(CONNECTION_STRING, {
            serverSelectionTimeoutMS: 30000, // Timeout for selecting server (30 seconds)
            socketTimeoutMS: 45000,          // Timeout for socket (45 seconds)
        });
        database = client.db(DATABASENAME);
        console.log("MongoDB Connection Successful");
    } catch (error) {
        console.error("Error connecting to MongoDB:", error);
        setTimeout(connectToMongoDB, 5000); // Retry connection after 5 seconds
    }
}

// Ensure 'uploads' directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Start server and connect to MongoDB
app.listen(5038, async () => {
    console.log("Server is listening on port 5038...");
    await connectToMongoDB(); // Connect to MongoDB when server starts
});


async function getWeatherConditions(latitude, longitude) {
    try {
        const config = {
            method: 'post',
            url: `https://Weather-API.proxy-production.allthingsdev.co/weather/getForecast?latitude=${latitude}&longitude=${longitude}&unit=celsius`,
            headers: { 
                'accept': '*/*', 
                'accept-language': 'en-US,en;q=0.9', 
                'origin': 'https://edition.cnn.com', 
                'priority': 'u=1, i', 
                'referer': 'https://edition.cnn.com/', 
                'sec-ch-ua': '"Not/A)Brand";v="8", "Chromium";v="126", "Google Chrome";v="126"', 
                'sec-ch-ua-mobile': '?0', 
                'sec-ch-ua-platform': '"Windows"', 
                'sec-fetch-dest': 'empty', 
                'sec-fetch-mode': 'cors', 
                'sec-fetch-site': 'cross-site', 
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', 
                'x-apihub-key': 'PAXwHxHhfC2wggZXpllwHFY9j8jn6NB8oAYWbAsZLAG3iI4Dq-', 
                'x-apihub-host': 'Weather-API.allthingsdev.co', 
                'x-apihub-endpoint': 'f5ba59cd-7870-46b6-8f91-3053fcd66349'
            }
        };

        const response = await axios.request(config);
        const { currentConditions } = response.data.data; // Access currentConditions object

        // Extract required weather information
        const temperature = currentConditions.temperature;
        const humidity = currentConditions.humidity;
        const weather = currentConditions.description;

        return { temperature, humidity, weather };
    } catch (error) {
        console.error('Error fetching weather conditions:', error);
        throw new Error('Failed to fetch weather conditions.');
    }
}



app.post('/uploadBoth', upload.single('image'), async (request, response) => {
    try {
        const imageFile = request.file;
        const { cropName, diseaseDescription, city, language } = request.body;
        const latitude = request.body.latitude;  // Get latitude from form data
        const longitude = request.body.longitude;
        let fontPath;

        // Use if-else to set the correct font based on the language
        if (language === 'हिंदी') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansDevanagari-Regular.ttf');
        } else if (language === 'தமிழ்') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansTamil-Regular.ttf');
        } else if (language === 'తెలుగు') {
            fontPath = path.resolve(__dirname, 'fonts', 'vemana2000.ttf');
        } else if (language === 'മലയാളം') {
            fontPath = path.resolve(__dirname, 'fonts', 'Manjari-Regular.ttf');
        } else if (language === 'ಕನ್ನಡ') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansKannada-Regular.ttf');
        } else {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSans-Regular.ttf');
        }
        const fontpath1 = fontPath;
        if (!imageFile) {
            return response.status(400).send("No file uploaded");
        }
        if (!cropName || !diseaseDescription) {
            return response.status(400).send("Please provide crop name and disease description.");
        }

        // Fetch latitude and longitude

        // Fetch weather conditions
        let weatherConditions;
        try {
            weatherConditions = await getWeatherConditions(latitude, longitude);
            console.log('weatherConditions:', weatherConditions);
        } catch (error) {
            return response.status(500).send("Failed to fetch weather conditions.");
        }
        const { temperature, humidity, weather } = weatherConditions;

        // Save image to disk for DL model processing
        const imagePath = path.join(uploadsDir, `${Date.now()}-${imageFile.originalname}`);
        fs.writeFileSync(imagePath, imageFile.buffer);
        const scriptPath = path.join(__dirname, 'predict_model.py');

        exec(`py ${scriptPath} "${imagePath.replace(/"/g, '\\"')}" 2>NUL`, async (err, stdout, stderr) => {
            if (err) {
                console.error("Error executing Python script:", err);
                return response.status(500).send("Error processing image");
            }
            if (stderr) {
                console.error("stderr from Python script:", stderr);
                return response.status(500).send("Error processing image");
            }

            try {
                const output = stdout.trim();
                const jsonMatch = output.match(/\{.*\}/s);

                if (jsonMatch) {
                    const jsonString = jsonMatch[0];
                    const type = jsonString.match(/"crop":\s*"([^"]*)"/);
                    const match = jsonString.match(/"predicted_class":\s*"([^"]*)"/);
                    const heatmapPath = jsonString.match(/"heatmap":\s*"([^"]*)"/);

                    if (!type || !match || !heatmapPath) {
                        throw new Error("Missing expected fields in JSON output");
                    }

                    const predictedClass = match[1];
                    const cropType = type[1];
                    const heatmapUrl = heatmapPath[1];

                    const heatmapBuffer = fs.readFileSync(heatmapUrl);

                    // Combined prompt using both image prediction and text input
                    const prompt = `Given the crop name ${cropName}, the detailed description of the disease affecting this crop: "${diseaseDescription}", and based on the prediction from the uploaded image indicating ${predictedClass} in ${cropType}, and considering the environmental conditions in ${city} with temperature ${temperature}°C, humidity ${humidity}%, and weather being ${weather}, evaluate the efficiency of different management methods for ${predictedClass} in ${cropType}. Develop a comprehensive management plan that integrates multiple strategies to prevent and control ${predictedClass} in ${cropType} production systems. Word limit is 600-700 words in ${language}.`;
                    const management_result = await model.generateContent(prompt);
                    let management_result_text = management_result.response.candidates[0].content.parts[0].text.trim();
                    management_result_text = management_result_text.replace(/[*#]/g, '');

                    const doc = new PDFDocument();
                    const pdfStream = new PassThrough();
                    const pdfBuffers = [];

                    doc.pipe(pdfStream);
                    doc.font(fontpath1)
                        .fontSize(12)
                        .text(management_result_text)
                        .text(" ")
                        .text(" ")                        
                        .fontSize(10)
                        .text("*Please note that the regions highlighted by the heatmap indicating diseased areas are approximate and may not be fully accurate in all cases.*", {
                            align: 'justify'
                        })
                        .fontSize(14)
                        .text("Diseased Region", { underline: true })
                        .image(heatmapUrl, {
                            fit: [250, 300], 
                            align: 'center',
                            valign: 'center'
                        });
                    doc.end();
                    pdfStream.on('data', (chunk) => {
                        pdfBuffers.push(chunk);
                    });

                    pdfStream.on('end', async () => {
                        const pdfBuffer = Buffer.concat(pdfBuffers);

                        const combinedDocument = {
                            filename: imageFile.originalname,
                            contentType: imageFile.mimetype,
                            image: imageFile.buffer,
                            disease: predictedClass,
                            crop_type: cropType,
                            management_plan: management_result_text,
                            pdf: pdfBuffer,
                            heatmap: heatmapBuffer,
                            location: city,
                            temperature,
                            humidity,
                            weather,
                            createdAt: new Date(),
                        };

                        const result = await database.collection("sihcollection").insertOne(combinedDocument);
                        response.json({ 
                            message: "Image and text information uploaded and processed successfully", 
                            imageId: result.insertedId, 
                            disease: predictedClass,
                            crop_type: cropType,
                            pdfId: result.insertedId,
                            heatmapId: result.insertedId,
                        });
                    });

                    pdfStream.on('error', (err) => {
                        console.error("Error generating PDF:", err);
                        response.status(500).json({ message: 'Failed to generate PDF' });
                    });
                } else {
                    throw new Error("JSON output not found in the script output");
                }
            } catch (parseError) {
                console.error("Error parsing JSON output from Python script:", parseError);
                response.status(500).send("Error parsing JSON output from Python script");
            }
        });
    } catch (error) {
        console.error("Error uploading and processing image and text:", error);
        response.status(500).send("Internal Server Error");
    }
});



// Endpoint to upload an image and predict
app.post('/uploadImage', upload.single('image'), async (request, response) => {
    try {
        const imageFile = request.file;
        const selectedlanguage = request.body.language;
        const userCity = request.body.city;
        const latitude = request.body.latitude;  // Get latitude from form data
        const longitude = request.body.longitude; // Get longitude from form data
        let fontPath;

 
        // Set the correct font based on the selected language
        if (selectedlanguage === 'हिंदी') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansDevanagari-Regular.ttf');
        } else if (selectedlanguage === 'தமிழ்') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansTamil-Regular.ttf');
        } else if (selectedlanguage === 'తెలుగు') {
            fontPath = path.resolve(__dirname, 'fonts', 'vemana2000.ttf');
        } else if (selectedlanguage === 'മലയാളം') {
            fontPath = path.resolve(__dirname, 'fonts', 'Manjari-Regular.ttf');
        } else if (selectedlanguage === 'ಕನ್ನಡ') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansKannada-Regular.ttf');
        } else {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSans-Regular.ttf');
        }

        if (!imageFile) {
            return response.status(400).send("No file uploaded");
        }

        // Use latitude and longitude from the form data instead of looking them up by city
        let weatherConditions;
        try {
            weatherConditions = await getWeatherConditions(latitude, longitude);
        } catch (error) {
            console.error('Error fetching weather conditions:', error.message);
            return response.status(500).send("Failed to fetch weather conditions.");
        }
        
        const { temperature, humidity, weather } = weatherConditions;

        // Save image to disk for DL model processing
        const imagePath = path.join(uploadsDir, `${Date.now()}-${imageFile.originalname}`);
        fs.writeFileSync(imagePath, imageFile.buffer);
        const scriptPath = path.join(__dirname, 'predict_model.py');

        exec(`py ${scriptPath} "${imagePath.replace(/"/g, '\\"')}" 2>NUL`, async (err, stdout, stderr) => {
            if (err) {
                console.error("Error executing Python script:", err);
                return response.status(500).send("Error processing image");
            }
            if (stderr) {
                console.error("stderr from Python script:", stderr);
                return response.status(500).send("Error processing image");
            }

            try {
                const output = stdout.trim();
                const jsonMatch = output.match(/\{.*\}/s);
                
                if (jsonMatch) {
                    const jsonString = jsonMatch[0];
                    const type = jsonString.match(/"crop":\s*"([^"]*)"/);
                    const match = jsonString.match(/"predicted_class":\s*"([^"]*)"/);
                    const heatmapPath = jsonString.match(/"heatmap":\s*"([^"]*)"/);
                    console.log({'type':type,'match':match});
                    const predictedClass = match[1];
                    const croptype = type[1];
                    const heatmapurl = heatmapPath[1];

                    let normal_text;
                    const heatmapBuffer = fs.readFileSync(heatmapurl); 

                    let prompt;
                    if (predictedClass !== 'normal' && predictedClass !== 'Healthy' && predictedClass != "healthy") {
                        prompt = `Evaluate the efficiency of different management methods for ${predictedClass} in ${croptype} based on scientific literature and field trials. Develop a comprehensive management plan that integrates multiple strategies to prevent and control ${predictedClass} in ${croptype} production systems, considering the environmental conditions such as temperature ${temperature}°C, humidity ${humidity}%, and weather conditions (${weather}). Word limit is 600-700 words in ${selectedlanguage}.`;
                    } else {
                        prompt = `What management methods should I follow to maintain the crop's healthy condition? Please include recommendations on proper irrigation, fertilization, pest and disease prevention, soil health maintenance, and any sustainable practices that can enhance the crop's resilience and productivity, considering the environmental conditions such as temperature ${temperature}°C, humidity ${humidity}%, and weather conditions (${weather}). Word limit is 600-700 words in ${selectedlanguage}.`;
                        normal_text = "Your crop is healthy. Below are the management methods to follow to maintain the crop's healthy condition.";
                    }
                    
                    const management_result = await model.generateContent(prompt);
                    let management_result_text = management_result.response.candidates[0].content.parts[0].text.trim();
                    management_result_text = management_result_text.replace(/[*#]/g, '');

                    const doc = new PDFDocument();
                    const pdfStream = new PassThrough();
                    const pdfBuffers = [];

                    doc.pipe(pdfStream);
                    doc.font(fontPath)
                        .fontSize(12)
                        .text(normal_text)
                        .text(" ")
                        .text(management_result_text)
                        .text(" ")
                        .text(" ")                        
                        .fontSize(10)
                        .text("*Please note that the regions highlighted by the heatmap indicating diseased areas are approximate and may not be fully accurate in all cases.*", {
                            align: 'justify'
                        })
                        .fontSize(14)
                        .text("Diseased Region", { underline: true })
                        .image(heatmapurl, {
                            fit: [250, 300], 
                            align: 'center',
                            valign: 'center' // Center vertically within the given dimensions
                        });
                    doc.end();

                    pdfStream.on('data', (chunk) => {
                        pdfBuffers.push(chunk);
                    });

                    pdfStream.on('end', async () => {
                        const pdfBuffer = Buffer.concat(pdfBuffers);

                        const imageDocument = {
                            filename: imageFile.originalname,
                            contentType: imageFile.mimetype,
                            image: imageFile.buffer,
                            disease: predictedClass,
                            crop_type: croptype,
                            management_plan: management_result_text,
                            pdf: pdfBuffer,
                            heatmap: heatmapBuffer,
                            location: userCity,
                            latitude,  // Save latitude
                            longitude, // Save longitude
                            createdAt: new Date(),
                        };

                        const result = await database.collection("sihcollection").insertOne(imageDocument);
                        response.json({ 
                            message: "Image uploaded and processed successfully", 
                            imageId: result.insertedId, 
                            disease: predictedClass,
                            crop_type: croptype,
                            pdfId: result.insertedId,
                            heatmapId: result.insertedId,
                        });
                    });

                    pdfStream.on('error', (err) => {
                        console.error("Error generating PDF:", err);
                        response.status(500).json({ message: 'Failed to generate PDF' });
                    });
                } else {
                    throw new Error("JSON output not found in the script output");
                }
            } catch (parseError) {
                console.error("Error parsing JSON output from Python script:", parseError);
                response.status(500).send("Error parsing JSON output from Python script");
            }
        });
    } catch (error) {
        console.error("Error uploading and processing image:", error);
        response.status(500).send("Internal Server Error");
    }
});

// Endpoint to upload text details
app.post('/uploadText', async (request, response) => {
    try {
        const { cropName, diseaseDescription, language, city } = request.body;
        
        const latitude = request.body.latitude;  // Get latitude from form data
        const longitude = request.body.longitude;
        let predictedClass = '';  // Variable to hold the disease name
        let fontPath;

        // Set the correct font based on the language
        if (language === 'हिंदी') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansDevanagari-Regular.ttf');
        } else if (language === 'தமிழ்') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansTamil-Regular.ttf');
        } else if (language === 'తెలుగు') {
            fontPath = path.resolve(__dirname, 'fonts', 'vemana2000.ttf');
        } else if (language === 'മലയാളം') {
            fontPath = path.resolve(__dirname, 'fonts', 'Manjari-Regular.ttf');
        } else if (language === 'ಕನ್ನಡ') {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSansKannada-Regular.ttf');
        } else {
            fontPath = path.resolve(__dirname, 'fonts', 'NotoSans-Regular.ttf');
        }

        const fontpath1 = fontPath;

        // Check if cropName and diseaseDescription are provided
        if (!cropName || !diseaseDescription) {
            return response.status(400).send("Please provide crop name and disease description.");
        }
        // Fetch weather conditions
        let weatherConditions;
        try {
            weatherConditions = await getWeatherConditions(latitude, longitude);
            console.log('weatherConditions:', weatherConditions);
        } catch (error) {
            return response.status(500).send("Failed to fetch weather conditions.");
        }
        const { temperature, humidity, weather } = weatherConditions;

        // Step 1: Identify the disease
        const diseasePrompt = `Based on the crop name "${cropName}" and the following disease description: "${diseaseDescription}", identify the disease name.please provide the disease name alone.`;
        const disease_result = await model.generateContent(diseasePrompt);
        console.log('disease:',disease_result.response.candidates[0]);
        predictedClass = disease_result.response.candidates[0].content.parts[0].text.trim();
        predictedClass = predictedClass.replace(/[*#]/g, '');
        // If no disease is identified, return an error
        if (!predictedClass) {
            return response.status(400).json({ message: "Unable to identify the disease. Please check the description and try again." });
        }

        // Step 2: Generate the management methods
        const managementPrompt = `For the crop "${cropName}" and the disease "${predictedClass}", please evaluate the efficiency of different management methods based on scientific literature and field trials. Develop a comprehensive management plan that integrates multiple strategies to prevent and control the identified disease in ${cropName} production systems, considering the environmental conditions such as temperature ${temperature}°C, humidity ${humidity}%, and weather conditions (${weather}). Word limit is 600-700 words in ${language || 'English'}.`;
        console.log(managementPrompt);
        const management_result = await model.generateContent(managementPrompt);
        let management_result_text = management_result.response.candidates[0].content.parts[0].text.trim();
        management_result_text = management_result_text.replace(/[*#]/g, '');

        // Step 3: Generate the PDF
        const doc = new PDFDocument();
        const pdfStream = new PassThrough();
        const pdfBuffers = [];

        doc.pipe(pdfStream);
        doc.font(fontpath1);
        doc.text(management_result_text);
        doc.end();

        // Collect PDF data in a buffer
        pdfStream.on('data', (chunk) => {
            pdfBuffers.push(chunk);
        });

        pdfStream.on('end', async () => {
            const pdfBuffer = Buffer.concat(pdfBuffers); // Combine all chunks to form the complete PDF

            // Create the document for MongoDB
            const textDocument = {
                crop_type: cropName,
                diseaseDescription: diseaseDescription,
                disease: predictedClass,  // Store the identified disease name
                management_plan: management_result_text,
                pdf: pdfBuffer, // Store PDF buffer in MongoDB
                location: city,
                createdAt: new Date(),
            };

            // Insert the document into the MongoDB collection
            const result = await database.collection("sihcollection").insertOne(textDocument);

            // Send the response with the inserted PDF ID
            response.json({ 
                message: "Text uploaded and processed successfully",
                disease: predictedClass,  // Include the disease name in the response
                crop_type: cropName,
                pdfId: result.insertedId, // Send the inserted PDF ID
            });
        });

        pdfStream.on('error', (err) => {
            console.error("Error generating PDF:", err);
            response.status(500).json({ message: 'Failed to generate PDF' });
        });
    } catch (error) {
        console.error("Error uploading text details:", error);
        response.status(500).send("Internal Server Error");
    }
});


// Endpoint to retrieve an image by ID
app.get('/getImage/:id', async (req, res) => {
    try {
        const imageId = req.params.id;
        if (!ObjectId.isValid(imageId)) {
            return res.status(400).send("Invalid image ID");
        }

        const image = await database.collection("sihcollection").findOne({ _id: new ObjectId(imageId) });
        if (!image) {
            return res.status(404).send("Image not found");
        }

        res.set('Content-Type', image.contentType);
        res.send(image.image.buffer);
    } catch (error) {
        console.error("Error retrieving image:", error);
        res.status(500).send("Internal Server Error");
    }
});

// Endpoint to retrieve the PDF by ID
app.get('/getPdf/:id', async (req, res) => {
    try {
        const pdfId = req.params.id;
        if (!ObjectId.isValid(pdfId)) {
            return res.status(400).send("Invalid PDF ID");
        }

        const pdfDocument = await database.collection("sihcollection").findOne({ _id: new ObjectId(pdfId) });
        if (!pdfDocument) {
            return res.status(404).send("PDF not found");
        }
        res.set('Content-Type', 'application/pdf');
        res.set('Content-Disposition', 'inline; filename="document.pdf"'); 
        res.send(pdfDocument.pdf.buffer);
    } catch (error) {
        console.error("Error retrieving PDF:", error);
        res.status(500).send("Internal Server Error");
    }
});

app.get('/generateAudio/:pdfId', async (request, response) => {
    const { pdfId } = request.params;
    const { language } = request.query;

    try {
        const document = await database.collection("sihcollection").findOne({ _id:new ObjectId(pdfId) });

        if (!document) {
            return response.status(404).json({ message: "Document not found" });
        }

        const textForAudio = document.management_plan;
        let languageCode = 'en'; // Default to English
        switch (language) {
            case 'हिंदी': languageCode = 'hi'; break;
            case 'தமிழ்': languageCode = 'ta'; break;
            case 'తెలుగు': languageCode = 'te'; break;
            case 'മലയാളം': languageCode = 'ml'; break;
            case 'ಕನ್ನಡ': languageCode = 'kn'; break;
            default: languageCode = 'en'; break;
        }

        const outputAudioPath = path.join(uploadsDir, `audio-${pdfId}.mp3`);
        const scriptPath = path.join(__dirname, 'generate_audio.py');

        exec(`py ${scriptPath} ${JSON.stringify(textForAudio)} ${languageCode} ${JSON.stringify(outputAudioPath)}`, (err, stdout, stderr) => {
            if (err || stderr) {
                console.error("Error executing TTS script:", err || stderr);
                return response.status(500).send("Error generating audio");
            }
            response.download(outputAudioPath, `management_plan_audio_${language}.mp3`);
        });
        
    } catch (error) {
        console.error("Error generating audio:", error);
        response.status(500).send("Internal Server Error");
    }
});


app.get('/diseases', async (req, res) => {
    const { months } = req.query;
    const dateThreshold = new Date();
    const types = new Set([
        'Apple',
        'Cherry',
        'Potato',
        'Tomato',
        'Corn',
        'StrawBerry',
        'Grape',
        'Peach',
        'Bell Pepper',
        'Orange',
        'rice',
        'wheat'
      ]);      
    dateThreshold.setMonth(dateThreshold.getMonth() - parseInt(months, 10));
    const cropTypesArray = Array.from(types);
    try {
        const diseases = await database.collection("sihcollection").aggregate([
            {
                $match: {
                    createdAt: { $gte: dateThreshold },
                    $or: cropTypesArray.map(type => ({
                        crop_type: { $regex: new RegExp(`^${type}$`, 'i') }
                    }))
                }
            },
            {
                $group: {
                    _id: {
                        location: { $toLower: '$location' },  // Add location to group by
                        disease: { $toLower: '$disease' },  
                        crop_type: { $toLower: '$crop_type' }  
                    },
                    totalCases: { $sum: 1 }
                }
            }
        ]).toArray();
        res.json(diseases);
    } catch (error) {
        console.error('Error fetching diseases:', error);
        res.status(500).send('Error fetching diseases');
    }
});


app.get('/locations', async (req, res) => {
    try {
        const locations = await database.collection("sihcollection").distinct("location");
        res.json(locations);
    } catch (error) {
        console.error('Error fetching locations:', error);
        res.status(500).send('Error fetching locations');
    }
});
