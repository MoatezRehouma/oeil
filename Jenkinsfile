pipeline {
    agent any
    options {
        disableConcurrentBuilds()
    }
    environment {
        DOCKER_REGISTRY = 'https://index.docker.io/v1/'
        DOCKER_IMAGE = 'nadhra-front:latest'
        DOCKER_REPO = 'mosofty/nadhra-front'
        DOCKER_TAG = 'latest'
    }
    stages {
        stage('Permissions') {
            steps {
                script {
                    sh 'chmod -R 775 *'
                }
            }
        }

        stage('Build & Tag Docker UAT image') {
            steps {
                script {
                    try {
                        withCredentials([usernamePassword(credentialsId: 'dockerlogin', usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
                            sh '''
                                echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
                                docker build --no-cache -t "$DOCKER_REPO:$DOCKER_TAG" .
                            '''
                        }
                    } catch (Exception e) {
                        currentBuild.result = 'FAILURE'
                        error "Docker build failed: ${e.getMessage()}"
                    }
                }
            }
        }

        stage('Push Docker UAT image') {
            steps {
                script {
                    try {
                        withCredentials([usernamePassword(credentialsId: 'dockerlogin', usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
                            sh '''
                                docker push "$DOCKER_REPO:$DOCKER_TAG"
                                docker rmi "$DOCKER_REPO:$DOCKER_TAG"
                            '''
                        }
                    } catch (Exception e) {
                        currentBuild.result = 'FAILURE'
                        throw e
                    }
                }
            }
        }
        stage('Deploy to Staging') {
            steps {
                script {
                    ansiblePlaybook(
                        playbook: 'ansible/ansible-nadhra-front.yaml',
                        inventory: 'ansible/ansible.inventory',
                        installation: 'ansible',
                        credentialsId: '89-serveur',
                        disableHostKeyChecking: true
                    )
                }
            }
        }
    }
}