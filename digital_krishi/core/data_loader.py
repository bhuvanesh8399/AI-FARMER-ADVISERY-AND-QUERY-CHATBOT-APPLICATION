import os
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter

DATA_PATH = "data/"

def load_and_split_documents():
    """
    Loads documents from the data directory and splits them into smaller chunks.
    """
    documents = []
    print("Loading documents from the 'data' directory...")
    for filename in os.listdir(DATA_PATH):
        file_path = os.path.join(DATA_PATH, filename)
        
        if filename.endswith('.pdf'):
            loader = PyPDFLoader(file_path)
            documents.extend(loader.load())
        elif filename.endswith('.txt'):
            loader = TextLoader(file_path, encoding='utf-8')
            documents.extend(loader.load())
    
    if not documents:
        print("No documents found in the 'data' folder. Please add your PDF/TXT files.")
        return []

    # Split the documents into smaller chunks for better processing
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    chunked_documents = text_splitter.split_documents(documents)
    
    print(f"Successfully loaded and split {len(documents)} documents into {len(chunked_documents)} chunks.")
    
    return chunked_documents