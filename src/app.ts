import express, { Request, Response } from 'express';
import path from 'path';
import multer from 'multer';
import * as fs from 'fs/promises';
const pdfParse = require('pdf-parse');

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/hello', (req: Request, res: Response) => {
  res.json({ message: 'Hello from the server!' });
});

// Handle PDF upload and parsing
app.post('/api/upload-pdf', upload.single('pdf'), async (req: Request, res: Response) => {
  try {
    console.log('Received file upload request');
    
    if (!req.file) {
      console.error('No file was uploaded');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('Processing file:', req.file);
    
    // Read the uploaded file
    console.log('Reading file from:', req.file.path);
    const dataBuffer = await fs.readFile(req.file.path);
    
    if (!dataBuffer || dataBuffer.length === 0) {
      throw new Error('Uploaded file is empty');
    }
    
    console.log('File size:', dataBuffer.length, 'bytes');
    
    // Parse the PDF
    console.log('Starting PDF parsing...');
    const data = await pdfParse(dataBuffer);
    
    if (!data || !data.text) {
      throw new Error('No text could be extracted from the PDF');
    }
    
    console.log('Successfully parsed PDF. Text length:', data.text.length, 'characters');
    
    // Clean up the uploaded file
    try {
      await fs.unlink(req.file.path);
      console.log('Temporary file cleaned up');
    } catch (cleanupError) {
      console.error('Error cleaning up temporary file:', cleanupError);
      // Continue even if cleanup fails
    }

    // Return the extracted text
    return res.json({
      success: true,
      text: data.text,
      pageCount: data.numpages,
      info: data.info
    });
  } catch (error) {
    console.error('Error processing PDF:', error);
    res.status(500).json({ 
      error: 'Failed to process PDF',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});

export default app;
